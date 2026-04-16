/**
 * S3 Bucket Configuration Script
 * Configures the keploreplit bucket with proper public read access
 */

import { S3Client, PutBucketPolicyCommand, PutPublicAccessBlockCommand, GetBucketPolicyCommand } from '@aws-sdk/client-s3';

const bucketName = 'keploreplit';
const region = 'eu-north-1';

const s3Client = new S3Client({
  region: region,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

// Bucket policy for public read access on images folder
const bucketPolicy = {
  Version: "2012-10-17",
  Statement: [
    {
      Sid: "PublicReadGetObject",
      Effect: "Allow",
      Principal: "*",
      Action: "s3:GetObject",
      Resource: `arn:aws:s3:::${bucketName}/images/*`
    }
  ]
};

async function configureBucket() {
  try {
    console.log('🔧 Configuring S3 bucket permissions...');
    
    // Step 1: Disable block public access for this specific bucket
    console.log('1. Updating public access block settings...');
    const publicAccessCommand = new PutPublicAccessBlockCommand({
      Bucket: bucketName,
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: false,
        IgnorePublicAcls: false,
        BlockPublicPolicy: false,
        RestrictPublicBuckets: false,
      },
    });
    
    await s3Client.send(publicAccessCommand);
    console.log('✅ Public access block updated');
    
    // Step 2: Apply bucket policy for public read access
    console.log('2. Applying bucket policy...');
    const policyCommand = new PutBucketPolicyCommand({
      Bucket: bucketName,
      Policy: JSON.stringify(bucketPolicy),
    });
    
    await s3Client.send(policyCommand);
    console.log('✅ Bucket policy applied');
    
    // Step 3: Verify policy is applied
    console.log('3. Verifying bucket policy...');
    const getPolicyCommand = new GetBucketPolicyCommand({
      Bucket: bucketName,
    });
    
    const policyResult = await s3Client.send(getPolicyCommand);
    console.log('✅ Current bucket policy:', JSON.parse(policyResult.Policy));
    
    console.log('🎉 S3 bucket configuration completed successfully!');
    console.log(`📡 Images in s3://${bucketName}/images/ are now publicly accessible`);
    
  } catch (error) {
    console.error('❌ S3 configuration error:', error);
    
    if (error.name === 'AccessDenied') {
      console.log('💡 Access denied. Make sure your AWS credentials have the following permissions:');
      console.log('   - s3:PutBucketPolicy');
      console.log('   - s3:PutBucketPublicAccessBlock');
      console.log('   - s3:GetBucketPolicy');
    }
  }
}

// Run configuration
configureBucket();