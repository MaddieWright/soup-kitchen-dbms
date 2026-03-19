import { useState } from 'react';
import { Alert, Button, DatePicker, Form, Input, message } from 'antd';

function VolunteerInsertForm({ onSuccess }) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(values) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/volunteers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          volunteerID: values.volunteerID,
          fullName: values.fullName,
          phone: values.phone || null,
          dateJoined: values.dateJoined ? values.dateJoined.format('YYYY-MM-DD') : null,
        }),
      });
      const data = await res.json();
      if (data.success) {
        message.success('Volunteer added successfully.');
        form.resetFields();
        onSuccess?.();
      } else {
        setError('Insert failed. The Volunteer ID may already exist.');
      }
    } catch {
      setError('Server error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form form={form} layout="vertical" onFinish={handleSubmit}>
      {error && (
        <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />
      )}
      <Form.Item
        name="volunteerID"
        label="Volunteer ID"
        rules={[{ required: true, message: 'Volunteer ID is required.' }]}
      >
        <Input placeholder="e.g. v006" />
      </Form.Item>
      <Form.Item
        name="fullName"
        label="Full Name"
        rules={[{ required: true, message: 'Full name is required.' }]}
      >
        <Input placeholder="e.g. Jane Doe" />
      </Form.Item>
      <Form.Item name="phone" label="Phone">
        <Input placeholder="e.g. 780-555-0199" />
      </Form.Item>
      <Form.Item name="dateJoined" label="Date Joined">
        <DatePicker style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item style={{ marginBottom: 0 }}>
        <Button type="primary" htmlType="submit" loading={loading} block>
          Add Volunteer
        </Button>
      </Form.Item>
    </Form>
  );
}

export default VolunteerInsertForm;
