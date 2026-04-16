import assert from 'assert';
import { AI_CLUB_EMAILS } from '../server/aiClubList';

const variants = [
  'PIOTR@KEPLO.COM',
  'Piotr@Keplo.com',
  'piotr@keplo.com'
];

for (const email of variants) {
  assert(
    AI_CLUB_EMAILS.includes(email.toLowerCase()),
    `Email ${email} should be recognized`
  );
}

console.log('AI club email case-insensitive checks passed');
