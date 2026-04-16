import cron from 'node-cron';
import { storage } from '../storage';
import { sendEmail } from './email';

export function startWeeklyDigestScheduler() {
  console.log('📬 Starting CC Weekly Digest scheduler...');

  const task = cron.schedule('0 9 * * 1', async () => {
    console.log('📬 Running weekly CC digest...');
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    try {
      const members = await storage.getCcMembers();
      const activeMembers = members.filter(
        (m) => m.ccMembershipStatus === 'active' && m.emailDigestEnabled !== false && m.email
      );

      if (activeMembers.length === 0) {
        console.log('📬 No opted-in members for digest');
        return;
      }

      const allPosts = await storage.getForumPosts(undefined, 100);
      const newPosts = allPosts.filter(
        (p) => p.createdAt && new Date(p.createdAt) >= oneWeekAgo
      );

      const allResources = await storage.getPublishedCcResources();
      const newResources = allResources.filter(
        (r) => r.createdAt && new Date(r.createdAt) >= oneWeekAgo
      );

      const announcements = await storage.getCcAnnouncements();
      const newAnnouncements = announcements.filter(
        (a) => a.createdAt && new Date(a.createdAt) >= oneWeekAgo
      );

      let sentCount = 0;
      let skipCount = 0;

      for (const member of activeMembers) {
        const reports = await storage.getCcReportsByUser(member.id);
        const recentReports = reports.filter(
          (r) =>
            r.status === 'ready' &&
            r.completedAt &&
            new Date(r.completedAt) >= oneWeekAgo
        );

        const hasActivity =
          newPosts.length > 0 ||
          newResources.length > 0 ||
          newAnnouncements.length > 0 ||
          recentReports.length > 0;

        if (!hasActivity) {
          skipCount++;
          continue;
        }

        const html = buildDigestHtml({
          firstName: member.firstName || 'Member',
          newPosts,
          newResources,
          newAnnouncements,
          recentReports,
        });

        const sent = await sendEmail(
          {
            to: member.email!,
            subject: 'Your Conversion Club Weekly Digest',
            html,
          },
          false
        );

        if (sent) sentCount++;
      }

      console.log(
        `📬 Weekly digest complete: sent=${sentCount}, skipped=${skipCount}, total=${activeMembers.length}`
      );
    } catch (error) {
      console.error('📬 Weekly digest failed:', error);
    }
  }, {
    scheduled: true,
    timezone: 'UTC',
  });

  console.log('📬 CC Weekly Digest scheduler initialized (Monday 09:00 UTC)');
  return task;
}

interface DigestData {
  firstName: string;
  newPosts: any[];
  newResources: any[];
  newAnnouncements: any[];
  recentReports: any[];
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function buildDigestHtml(data: DigestData): string {
  const sections: string[] = [];

  if (data.recentReports.length > 0) {
    const items = data.recentReports
      .map((r) => `<li>ASIN ${escapeHtml(r.asin || '')} (${escapeHtml(r.marketplace || '')}) - Ready to view</li>`)
      .join('');
    sections.push(`
      <div style="margin-bottom: 24px;">
        <h3 style="color: #F5BE01; margin-bottom: 8px;">Report Updates</h3>
        <ul style="padding-left: 20px; color: #ccc;">${items}</ul>
      </div>
    `);
  }

  if (data.newPosts.length > 0) {
    const items = data.newPosts
      .slice(0, 5)
      .map((p) => `<li>${escapeHtml(p.title || '')}</li>`)
      .join('');
    const extra = data.newPosts.length > 5 ? `<p style="color: #888; font-size: 13px;">...and ${data.newPosts.length - 5} more</p>` : '';
    sections.push(`
      <div style="margin-bottom: 24px;">
        <h3 style="color: #F5BE01; margin-bottom: 8px;">New Community Posts (${data.newPosts.length})</h3>
        <ul style="padding-left: 20px; color: #ccc;">${items}</ul>
        ${extra}
      </div>
    `);
  }

  if (data.newResources.length > 0) {
    const items = data.newResources
      .slice(0, 5)
      .map((r) => `<li>${escapeHtml(r.title || '')}</li>`)
      .join('');
    sections.push(`
      <div style="margin-bottom: 24px;">
        <h3 style="color: #F5BE01; margin-bottom: 8px;">New Resources (${data.newResources.length})</h3>
        <ul style="padding-left: 20px; color: #ccc;">${items}</ul>
      </div>
    `);
  }

  if (data.newAnnouncements.length > 0) {
    const items = data.newAnnouncements
      .map((a) => `<li>${escapeHtml(a.title || '')}</li>`)
      .join('');
    sections.push(`
      <div style="margin-bottom: 24px;">
        <h3 style="color: #F5BE01; margin-bottom: 8px;">Announcements (${data.newAnnouncements.length})</h3>
        <ul style="padding-left: 20px; color: #ccc;">${items}</ul>
      </div>
    `);
  }

  const appUrl = process.env.REPLIT_DEV_DOMAIN
    ? `https://${process.env.REPLIT_DEV_DOMAIN}`
    : process.env.REPL_SLUG
    ? `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`
    : 'https://keplo.com';

  return `
    <!DOCTYPE html>
    <html>
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #0F1419; color: #ffffff; margin: 0; padding: 0;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: #F5BE01; color: #000000; padding: 24px; border-radius: 10px 10px 0 0; text-align: center;">
            <h1 style="margin: 0; font-size: 22px;">Conversion Club Weekly Digest</h1>
          </div>
          <div style="background: #1a1f24; padding: 30px; border: 1px solid #333; border-radius: 0 0 10px 10px;">
            <p>Hey ${data.firstName},</p>
            <p>Here's what happened in the Conversion Club this week:</p>
            ${sections.join('')}
            <div style="text-align: center; margin-top: 24px;">
              <a href="${appUrl}/cc/dashboard" style="display: inline-block; padding: 12px 24px; background: #F5BE01; color: #000; text-decoration: none; border-radius: 8px; font-weight: bold;">
                Go to Dashboard
              </a>
            </div>
            <p style="color: #888; font-size: 12px; margin-top: 24px; text-align: center;">
              You can manage your digest preferences in <a href="${appUrl}/cc/settings" style="color: #F5BE01;">CC Settings</a>.
            </p>
          </div>
        </div>
      </body>
    </html>
  `;
}
