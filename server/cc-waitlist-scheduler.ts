import cron from 'node-cron';
import { storage } from './storage';
import { sendCcWaitlistInviteEmail } from './services/email';
import { nanoid } from 'nanoid';

export function startCcWaitlistScheduler() {
  console.log('📋 Starting CC Waitlist Advancement scheduler...');
  
  const task = cron.schedule('0 10 * * *', async () => {
    const runTime = new Date().toISOString();
    console.log('🔄 Starting CC waitlist advancement check...');
    console.log(`   Run time: ${runTime}`);
    
    try {
      const released = await storage.releaseExpiredInviteSeats();
      if (released > 0) {
        console.log(`🔓 Released ${released} expired invite seat(s)`);
      }

      const availableSeats = await storage.getAvailableCcSeats();
      console.log(`📊 Available CC seats: ${availableSeats}`);
      
      if (availableSeats <= 0) {
        console.log('   No available seats - skipping waitlist advancement');
        return;
      }

      const waitlisted = await storage.getOldestWaitlistedApplications(availableSeats);
      
      if (waitlisted.length === 0) {
        console.log('   No waitlisted applicants to advance');
        return;
      }

      let advanced = 0;
      let errors: string[] = [];

      for (const application of waitlisted) {
        try {
          const seatReserved = await storage.reserveCcSeat();
          if (!seatReserved) {
            console.log(`   No more seats available after advancing ${advanced} applicant(s)`);
            break;
          }

          const token = nanoid(32);
          const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000);

          const appUrl = process.env.REPLIT_DEV_DOMAIN 
            ? `https://${process.env.REPLIT_DEV_DOMAIN}`
            : process.env.REPL_SLUG 
              ? `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`
              : 'https://keplo.com';
          
          const signupUrl = `${appUrl}/account-choice?invite=${token}`;
          
          try {
            await sendCcWaitlistInviteEmail({
              email: application.email,
              name: application.name,
              signupUrl,
              expiresAt,
            });
          } catch (emailError) {
            await storage.releaseCcSeat();
            throw new Error(`Email send failed: ${emailError instanceof Error ? emailError.message : 'Unknown'}`);
          }

          await storage.createCcAccessInvite(application.id, application.email, token, expiresAt);
          await storage.updateCcApplicationStatus(application.id, 'approved', 'system-waitlist-scheduler');

          advanced++;
          console.log(`   ✅ Advanced waitlist applicant: ${application.email} (was position #${application.waitlistPosition})`);
        } catch (error) {
          const errMsg = `Failed to advance ${application.email}: ${error instanceof Error ? error.message : 'Unknown error'}`;
          errors.push(errMsg);
          console.error(`   ❌ ${errMsg}`);
        }
      }

      console.log(`✅ Waitlist advancement completed:`);
      console.log(`   - Advanced: ${advanced} applicant(s)`);
      console.log(`   - Errors: ${errors.length}`);
      
    } catch (error) {
      console.error('❌ CC waitlist advancement failed:', error);
    }
  }, {
    scheduled: true,
    timezone: "UTC"
  });

  console.log('✅ CC Waitlist scheduler initialized');
  console.log('📅 Schedule: Daily at 10:00 AM UTC');
  
  return task;
}