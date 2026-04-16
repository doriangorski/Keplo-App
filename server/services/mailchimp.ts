import crypto from 'crypto';

// Check if Mailchimp is configured
const API_KEY = process.env.MAILCHIMP_API_KEY;
const LIST_ID = process.env.MAILCHIMP_LIST_ID;
const mailchimpEnabled = !!(API_KEY && LIST_ID);

// Only set up Mailchimp configuration if enabled
let BASIC_AUTH_HEADER: string | undefined;
let datacenter: string | undefined;
let BASE_URL: string | undefined;

if (mailchimpEnabled) {
  // Mailchimp API requires HTTP Basic auth where the API key is used as the
  // password. The username portion can be any string. We'll reuse the common
  // "anystring" placeholder and pre-compute the Authorization header value.
  BASIC_AUTH_HEADER = 'Basic ' + Buffer.from('anystring:' + API_KEY).toString('base64');
  
  // Extract datacenter from API key (e.g., "us1" from "abc123-us1")
  datacenter = API_KEY.split('-')[1];
  BASE_URL = `https://${datacenter}.api.mailchimp.com/3.0`;
  
  console.log('✅ Mailchimp integration enabled');
} else {
  const missingVars = [];
  if (!API_KEY) missingVars.push('MAILCHIMP_API_KEY');
  if (!LIST_ID) missingVars.push('MAILCHIMP_LIST_ID');
  
  console.warn('⚠️ Mailchimp integration disabled - missing environment variables:', missingVars.join(', '));
  console.warn('⚠️ Email list subscriptions will be skipped. To enable, set the required environment variables.');
}

interface MailchimpSubscriber {
  email_address: string;
  status: 'subscribed' | 'unsubscribed' | 'cleaned' | 'pending';
  merge_fields?: {
    FNAME?: string;
    LNAME?: string;
    [key: string]: any;
  };
  tags?: string[];
}

export async function addToMailchimpList(
  email: string, 
  firstName?: string, 
  lastName?: string,
  tags: string[] = []
): Promise<boolean> {
  // Check if Mailchimp is configured
  if (!mailchimpEnabled) {
    console.log(`📧 Mailchimp disabled - skipping subscription for ${email}`);
    return true; // Return true to not block user flows
  }

  try {
    // Create subscriber hash for upsert (required by Mailchimp API)
    const subscriberHash = crypto
      .createHash('md5')
      .update(email.toLowerCase())
      .digest('hex');

    const subscriber: MailchimpSubscriber = {
      email_address: email,
      status: 'subscribed',
      merge_fields: {
        ...(firstName && { FNAME: firstName }),
        ...(lastName && { LNAME: lastName }),
      },
      tags: ['Keplo User', ...tags]
    };

    const response = await fetch(
      `${BASE_URL}/lists/${LIST_ID}/members/${subscriberHash}`,
      {
        method: 'PUT', // Use PUT for upsert behavior
        headers: {
          // Use Basic auth as required by Mailchimp
          'Authorization': BASIC_AUTH_HEADER!,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(subscriber),
      }
    );

    if (response.ok) {
      const result = await response.json();
      console.log(`✅ Successfully added ${email} to Mailchimp list:`, result.status);
      return true;
    } else {
      const errorText = await response.text();
      let error;
      try {
        error = JSON.parse(errorText);
      } catch {
        error = { message: errorText };
      }
      
      console.error(`❌ Mailchimp API error for ${email}:`, {
        status: response.status,
        statusText: response.statusText,
        error: error,
        listId: LIST_ID,
        datacenter: datacenter
      });
      
      // Log specific error details for debugging
      if (response.status === 401) {
        console.error('⚠️ Mailchimp authentication failed - check API key');
      } else if (response.status === 404) {
        console.error('⚠️ Mailchimp list not found - check LIST_ID');
      }
      
      // Don't fail the signup process if Mailchimp fails
      // Just log the error and continue
      return false;
    }
  } catch (error) {
    console.error('Error adding to Mailchimp:', error);
    return false;
  }
}

export async function tagMailchimpUser(
  email: string, 
  tags: string[]
): Promise<boolean> {
  // Check if Mailchimp is configured
  if (!mailchimpEnabled) {
    console.log(`📧 Mailchimp disabled - skipping tags for ${email}`);
    return true; // Return true to not block user flows
  }

  try {
    const subscriberHash = crypto
      .createHash('md5')
      .update(email.toLowerCase())
      .digest('hex');

    const response = await fetch(
      `${BASE_URL}/lists/${LIST_ID}/members/${subscriberHash}/tags`,
      {
        method: 'POST',
        headers: {
          // Use Basic auth as required by Mailchimp
          'Authorization': BASIC_AUTH_HEADER!,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tags: tags.map(tag => ({ name: tag, status: 'active' }))
        }),
      }
    );

    if (response.ok) {
      console.log(`Successfully tagged ${email} with:`, tags);
      return true;
    } else {
      const error = await response.json();
      console.error('Mailchimp tagging error:', error);
      return false;
    }
  } catch (error) {
    console.error('Error tagging Mailchimp user:', error);
    return false;
  }
}

export async function removeMailchimpTag(
  email: string, 
  tag: string
): Promise<boolean> {
  // Check if Mailchimp is configured
  if (!mailchimpEnabled) {
    console.log(`📧 Mailchimp disabled - skipping tag removal for ${email}`);
    return true; // Return true to not block user flows
  }

  try {
    const subscriberHash = crypto
      .createHash('md5')
      .update(email.toLowerCase())
      .digest('hex');

    const response = await fetch(
      `${BASE_URL}/lists/${LIST_ID}/members/${subscriberHash}/tags`,
      {
        method: 'POST',
        headers: {
          'Authorization': BASIC_AUTH_HEADER!,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tags: [{ name: tag, status: 'inactive' }]
        }),
      }
    );

    if (response.ok) {
      console.log(`Successfully removed tag "${tag}" from ${email}`);
      return true;
    } else {
      const error = await response.json();
      console.error('Mailchimp tag removal error:', error);
      return false;
    }
  } catch (error) {
    console.error('Error removing Mailchimp tag:', error);
    return false;
  }
}

// Export mailchimpEnabled flag for external checks
export { mailchimpEnabled };

export async function updateMailchimpSubscriber(
  email: string,
  updates: {
    firstName?: string;
    lastName?: string;
    tags?: string[];
    status?: 'subscribed' | 'unsubscribed';
  }
): Promise<boolean> {
  // Check if Mailchimp is configured
  if (!mailchimpEnabled) {
    console.log(`📧 Mailchimp disabled - skipping subscriber update for ${email}`);
    return true; // Return true to not block user flows
  }

  try {
    const subscriberHash = crypto
      .createHash('md5')
      .update(email.toLowerCase())
      .digest('hex');

    const updateData: any = {};
    
    if (updates.status) {
      updateData.status = updates.status;
    }
    
    if (updates.firstName || updates.lastName) {
      updateData.merge_fields = {
        ...(updates.firstName && { FNAME: updates.firstName }),
        ...(updates.lastName && { LNAME: updates.lastName }),
      };
    }

    const response = await fetch(
      `${BASE_URL}/lists/${LIST_ID}/members/${subscriberHash}`,
      {
        method: 'PATCH',
        headers: {
          // Use Basic auth as required by Mailchimp
          'Authorization': BASIC_AUTH_HEADER!,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      }
    );

    if (response.ok) {
      console.log(`Successfully updated ${email} in Mailchimp`);
      
      // Add tags if specified
      if (updates.tags && updates.tags.length > 0) {
        await tagMailchimpUser(email, updates.tags);
      }
      
      return true;
    } else {
      const error = await response.json();
      console.error('Mailchimp update error:', error);
      return false;
    }
  } catch (error) {
    console.error('Error updating Mailchimp subscriber:', error);
    return false;
  }
}