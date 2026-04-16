// Unit6 Quote Service - uses Gmail integration
import { sendEmail } from './services/email';

interface QuoteRequest {
  name: string;
  email: string;
  message: string;
}

export async function sendQuoteRequestEmail(data: QuoteRequest): Promise<boolean> {
  console.log('📧 Attempting to send quote request emails...');
  console.log('   To:', 'dorian@keplo.com');
  console.log('   Customer:', data.email);

  try {
    // Email to Unit6 Studio team
    const teamEmailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0;">New Quote Request</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Unit6 Studio Professional Services</p>
        </div>
        
        <div style="background: #f7f7f7; padding: 30px; border-radius: 0 0 10px 10px;">
          <div style="background: white; padding: 25px; border-radius: 8px; margin-bottom: 20px;">
            <h2 style="color: #333; margin-top: 0; border-bottom: 2px solid #667eea; padding-bottom: 10px;">Contact Information</h2>
            
            <p style="margin: 15px 0;">
              <strong style="color: #666;">Name:</strong><br>
              <span style="color: #333; font-size: 16px;">${data.name}</span>
            </p>
            
            <p style="margin: 15px 0;">
              <strong style="color: #666;">Email:</strong><br>
              <a href="mailto:${data.email}" style="color: #667eea; font-size: 16px; text-decoration: none;">${data.email}</a>
            </p>
          </div>
          
          <div style="background: white; padding: 25px; border-radius: 8px;">
            <h2 style="color: #333; margin-top: 0; border-bottom: 2px solid #667eea; padding-bottom: 10px;">Project Details</h2>
            
            <div style="color: #333; line-height: 1.6; white-space: pre-wrap;">${data.message}</div>
          </div>
          
          <div style="margin-top: 20px; padding: 15px; background: #e6f2ff; border-left: 4px solid #667eea; border-radius: 4px;">
            <p style="margin: 0; color: #333;">
              <strong>Next Steps:</strong> Reply directly to ${data.email} with a custom quote and timeline.
            </p>
          </div>
        </div>
        
        <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
          <p>This quote request was submitted via Keplo Platform</p>
        </div>
      </div>
    `;

    const teamEmailText = `
      New Quote Request from Unit6 Studio
      
      Name: ${data.name}
      Email: ${data.email}
      
      Project Details:
      ${data.message}
      
      Reply directly to ${data.email} with a custom quote.
    `;

    // Confirmation email to the customer
    const customerEmailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0;">Thank You for Your Interest!</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">We've received your quote request</p>
        </div>
        
        <div style="background: #f7f7f7; padding: 30px; border-radius: 0 0 10px 10px;">
          <div style="background: white; padding: 25px; border-radius: 8px;">
            <h2 style="color: #333; margin-top: 0;">Hello ${data.name},</h2>
            
            <p style="color: #666; line-height: 1.6;">
              Thank you for reaching out to Unit6 Studio! We've received your quote request and are excited about the opportunity to help transform your Amazon business.
            </p>
            
            <p style="color: #666; line-height: 1.6;">
              Our team will review your requirements and get back to you within 24 hours with a custom proposal tailored to your specific needs.
            </p>
            
            <div style="background: #f0f4f8; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #333; margin-top: 0;">What Happens Next?</h3>
              <ul style="color: #666; line-height: 1.8;">
                <li>Our team will analyze your requirements</li>
                <li>We'll prepare a detailed custom proposal</li>
                <li>You'll receive our quote within 24 hours</li>
                <li>We'll schedule a call to discuss your project</li>
              </ul>
            </div>
            
            <p style="color: #666; line-height: 1.6;">
              In the meantime, feel free to visit our website at <a href="https://www.unit6.studio" style="color: #667eea;">www.unit6.studio</a> to learn more about our services and see examples of our work.
            </p>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0;">
              <p style="color: #999; font-size: 14px; margin: 0;">
                If you have any immediate questions, please don't hesitate to reach out.
              </p>
            </div>
          </div>
        </div>
        
        <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
          <p>Unit6 Studio - Your Amazon Creative Partner</p>
          <p><a href="https://www.unit6.studio" style="color: #667eea;">www.unit6.studio</a></p>
        </div>
      </div>
    `;

    const customerEmailText = `
      Hello ${data.name},
      
      Thank you for reaching out to Unit6 Studio! We've received your quote request and are excited about the opportunity to help transform your Amazon business.
      
      Our team will review your requirements and get back to you within 24 hours with a custom proposal tailored to your specific needs.
      
      What Happens Next?
      - Our team will analyze your requirements
      - We'll prepare a detailed custom proposal
      - You'll receive our quote within 24 hours
      - We'll schedule a call to discuss your project
      
      In the meantime, feel free to visit our website at www.unit6.studio to learn more about our services.
      
      Best regards,
      Unit6 Studio Team
    `;

    // Send both emails
    console.log('📤 Sending team notification email...');
    const teamResult = await sendEmail({
      to: 'dorian@keplo.com',
      subject: `New Quote Request from ${data.name}`,
      html: teamEmailHtml,
      text: teamEmailText
    }, false);
    
    console.log('📤 Sending customer confirmation email...');
    const customerResult = await sendEmail({
      to: data.email,
      subject: 'Quote Request Received - Unit6 Studio',
      html: customerEmailHtml,
      text: customerEmailText
    }, false);
    
    if (teamResult && customerResult) {
      console.log('✅ Quote request emails sent successfully');
      return true;
    } else {
      console.log('⚠️ Some emails may have failed to send');
      return teamResult || customerResult;
    }
  } catch (error: any) {
    console.error('❌ Error sending quote request emails:', error);
    return false;
  }
}
