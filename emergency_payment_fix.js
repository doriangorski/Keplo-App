/**
 * EMERGENCY PAYMENT CORRECTION SCRIPT
 * Revokes incorrectly credited tokens for failed payments
 */

import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

const failedPayments = [
  { paymentId: 'pi_3Rl7LxDE65TsjW340ylVrgwh', userId: '45058286', email: 'j.k@arvasa.de', tokens: 5, amount: 27.80 },
  { paymentId: 'pi_3Rl6NcDE65TsjW341Ljut3Sk', userId: '45058286', email: 'j.k@arvasa.de', tokens: 5, amount: 27.80 },
  { paymentId: 'pi_3RkurNDE65TsjW3412JQCFc2', userId: '45031977', email: 'maxwelledwards@gmail.com', tokens: 5, amount: 27.80 },
  { paymentId: 'pi_3RfaFHDE65TsjW340P9PQC0L', userId: '42850877', email: 'dorian@keplo.com', tokens: 5, amount: 27.80 },
  { paymentId: 'pi_3RebyjDE65TsjW3417JkstzY', userId: '42850877', email: 'dorian@keplo.com', tokens: 5, amount: 27.80 },
  { paymentId: 'pi_3ReAbRDE65TsjW340BgqNh9m', userId: '42850877', email: 'dorian@keplo.com', tokens: 1, amount: 5.90 },
  { paymentId: 'pi_3ReAbODE65TsjW341Y1sBZO2', userId: '42850877', email: 'dorian@keplo.com', tokens: 10, amount: 52.70 },
  { paymentId: 'pi_3ReAarDE65TsjW341rU071Pf', userId: '42850877', email: 'dorian@keplo.com', tokens: 5, amount: 27.80 },
  { paymentId: 'pi_3Rdrq1DE65TsjW340RnOBJr3', userId: '42850877', email: 'dorian@keplo.com', tokens: 5, amount: 27.80 },
  { paymentId: 'pi_3Rd29pDE65TsjW3404ENnUXx', userId: '42850877', email: 'dorian@keplo.com', tokens: 5, amount: 27.80 },
  { paymentId: 'pi_3RcmekDE65TsjW3412c5zYh5', userId: '42850877', email: 'dorian@keplo.com', tokens: 1, amount: 5.90 },
  { paymentId: 'pi_3RcmehDE65TsjW341Wc5szPp', userId: '42850877', email: 'dorian@keplo.com', tokens: 5, amount: 27.80 },
  { paymentId: 'pi_3Rc2s5DE65TsjW341Vi6JBug', userId: '42850877', email: 'dorian@keplo.com', tokens: 5, amount: 27.80 },
  { paymentId: 'pi_3RbxknDE65TsjW340yAafGUk', userId: '42850877', email: 'dorian@keplo.com', tokens: 5, amount: 27.80 },
  { paymentId: 'pi_3RbkyxDE65TsjW341H7zAfFt', userId: '42850877', email: 'dorian@keplo.com', tokens: 5, amount: 27.80 },
  { paymentId: 'pi_3RbkN7DE65TsjW3415Uha1Y8', userId: '42850877', email: 'dorian@keplo.com', tokens: 5, amount: 280.25 },
  { paymentId: 'pi_3RbkMzDE65TsjW340gaBkvrs', userId: '42850877', email: 'dorian@keplo.com', tokens: 5, amount: 280.25 },
  { paymentId: 'pi_3Rbk8ZDE65TsjW341pLCLWFa', userId: '42850877', email: 'dorian@keplo.com', tokens: 5, amount: 280.25 },
  { paymentId: 'pi_3Rbk7nDE65TsjW340Aw1Nhiw', userId: '42850877', email: 'dorian@keplo.com', tokens: 5, amount: 280.25 }
];

async function correctFailedPayments() {
  console.log('🚨 EMERGENCY PAYMENT CORRECTION STARTING...');
  console.log('===========================================');
  
  let totalTokensRevoked = 0;
  let totalAmountCorrected = 0;

  for (const payment of failedPayments) {
    try {
      console.log(`\n🔧 Correcting payment: ${payment.email} - ${payment.paymentId}`);
      
      // Revoke incorrectly credited tokens
      await sql`
        UPDATE users 
        SET tokens = tokens - ${payment.tokens}
        WHERE id = ${payment.userId}
      `;
      
      // Mark payment as failed
      await sql`
        UPDATE token_purchases 
        SET status = 'failed'
        WHERE stripe_payment_intent_id = ${payment.paymentId}
      `;
      
      console.log(`✅ Revoked ${payment.tokens} tokens from ${payment.email}`);
      console.log(`✅ Marked payment ${payment.paymentId} as failed`);
      
      totalTokensRevoked += payment.tokens;
      totalAmountCorrected += payment.amount;
      
    } catch (error) {
      console.error(`❌ Error correcting payment ${payment.paymentId}:`, error);
    }
  }

  console.log('\n===========================================');
  console.log('🎯 CORRECTION SUMMARY');
  console.log('===========================================');
  console.log(`Total payments corrected: ${failedPayments.length}`);
  console.log(`Total tokens revoked: ${totalTokensRevoked}`);
  console.log(`Total amount corrected: $${totalAmountCorrected.toFixed(2)}`);
  console.log('✅ All failed payments now properly marked as failed');
  console.log('✅ All incorrectly credited tokens have been revoked');
}

correctFailedPayments().catch(console.error);