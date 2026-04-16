interface ClickUpTask {
  name: string;
  description: string;
  status: string;
  priority: number;
  due_date?: number;
  custom_fields?: any[];
  attachments?: any[];
}

export async function createClickUpTask(taskData: ClickUpTask) {
  if (!process.env.CLICKUP_API_TOKEN || !process.env.CLICKUP_FOLDER_ID) {
    console.warn('ClickUp not configured, skipping task creation');
    return null;
  }

  try {
    const response = await fetch(`https://api.clickup.com/api/v2/list/${process.env.CLICKUP_FOLDER_ID}/task`, {
      method: 'POST',
      headers: {
        'Authorization': process.env.CLICKUP_API_TOKEN!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(taskData),
    });

    if (!response.ok) {
      throw new Error(`ClickUp API error: ${response.statusText}`);
    }

    return response.json();
  } catch (error) {
    console.error('ClickUp task creation failed:', error);
    return null;
  }
}

export async function updateClickUpTask(taskId: string, updates: Partial<ClickUpTask>) {
  if (!process.env.CLICKUP_API_TOKEN) {
    console.warn('ClickUp not configured, skipping task update');
    return false;
  }

  try {
    const response = await fetch(`https://api.clickup.com/api/v2/task/${taskId}`, {
      method: 'PUT',
      headers: {
        'Authorization': process.env.CLICKUP_API_TOKEN!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updates),
    });

    return response.ok;
  } catch (error) {
    console.error('ClickUp task update failed:', error);
    return false;
  }
}