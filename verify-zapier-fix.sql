-- Verify that all 33 affected Zapier users have been fixed
-- This script checks the is_zapier_user flag for all affected emails

SELECT 
    email,
    id,
    is_zapier_user,
    auth_token IS NOT NULL as has_auth_token,
    legacy_zapier_id
FROM users 
WHERE email IN (
    'paul@handpickedhut.co.uk',
    'jof.inspiratek@gmail.com',
    'saurabh@gravitiq.com',
    'nikhil@rustictown.com',
    'josh@homespunllc.com',
    'silviutrisca93@gmail.com',
    'nicola@prodigy-media.com',
    'razvan.sionca@gmail.com',
    'ignacio@thesmithfund.com',
    'ben@benkoeck.com',
    'jakob@sl2group.com',
    'sports.medica@gmail.com',
    'mathias@luckyegg.co',
    'saud.sal33m@gmail.com',
    'jordan@happyinnovations.com',
    'ryan@theamazonwhisperer.com',
    'paul.sheriffs@handpickedhut.co.uk',
    'selcuk@klarandco.com',
    'kris@k9warehouse.com',
    'morrissued@gmail.com',
    'salomonstroh@gmail.com',
    'eddie@amplifyecomm.com',
    'sml.basilio@gmail.com',
    'robjames.kent@gmail.com',
    'direct-test@example.com',
    'test-webhook@example.com',
    'merissa@savvyandsorted.com',
    'ben@summitcreekpartners.com',
    'hello@shoplotuslinen.com',
    'margalliot@gmail.com',
    'info@calzette.co.uk',
    'sanchit@californiadesignden.com',
    'ktools2020@gmail.com'
)
ORDER BY email;

-- Count summary
SELECT 
    COUNT(*) as total_users,
    SUM(CASE WHEN is_zapier_user = TRUE THEN 1 ELSE 0 END) as fixed_users,
    SUM(CASE WHEN is_zapier_user = FALSE OR is_zapier_user IS NULL THEN 1 ELSE 0 END) as unfixed_users
FROM users 
WHERE email IN (
    'paul@handpickedhut.co.uk',
    'jof.inspiratek@gmail.com',
    'saurabh@gravitiq.com',
    'nikhil@rustictown.com',
    'josh@homespunllc.com',
    'silviutrisca93@gmail.com',
    'nicola@prodigy-media.com',
    'razvan.sionca@gmail.com',
    'ignacio@thesmithfund.com',
    'ben@benkoeck.com',
    'jakob@sl2group.com',
    'sports.medica@gmail.com',
    'mathias@luckyegg.co',
    'saud.sal33m@gmail.com',
    'jordan@happyinnovations.com',
    'ryan@theamazonwhisperer.com',
    'paul.sheriffs@handpickedhut.co.uk',
    'selcuk@klarandco.com',
    'kris@k9warehouse.com',
    'morrissued@gmail.com',
    'salomonstroh@gmail.com',
    'eddie@amplifyecomm.com',
    'sml.basilio@gmail.com',
    'robjames.kent@gmail.com',
    'direct-test@example.com',
    'test-webhook@example.com',
    'merissa@savvyandsorted.com',
    'ben@summitcreekpartners.com',
    'hello@shoplotuslinen.com',
    'margalliot@gmail.com',
    'info@calzette.co.uk',
    'sanchit@californiadesignden.com',
    'ktools2020@gmail.com'
);