import { useState } from 'react';
import { Alert, Button, Form, Input, Select, Space, message } from 'antd';

function VolunteerUpdatePanel({ volunteers, onSuccess }) {
  const [selectedId, setSelectedId] = useState(null);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  function handleSelect(id) {
    setSelectedId(id);
    setError(null);
    const vol = volunteers.find(v => v.volunteerId === id);
    if (vol) {
      form.setFieldsValue({ fullName: vol.fullName, phone: vol.phone });
    }
  }

  async function handleSubmit(values) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/volunteers/${encodeURIComponent(selectedId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (data.success) {
        message.success('Volunteer updated successfully.');
        onSuccess?.();
      } else {
        setError('Update failed. Please try again.');
      }
    } catch {
      setError('Server error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Select
        style={{ width: '100%' }}
        placeholder="Select a volunteer to edit"
        onChange={handleSelect}
        value={selectedId}
        options={volunteers.map(v => ({
          value: v.volunteerId,
          label: `${v.volunteerId} - ${v.fullName}`,
        }))}
      />

      {selectedId && (
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          {error && (
            <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />
          )}
          <Form.Item
            name="fullName"
            label="Full Name"
            rules={[{ required: true, message: 'Full name is required.' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="Phone">
            <Input />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" loading={loading} block>
              Save Changes
            </Button>
          </Form.Item>
        </Form>
      )}
    </Space>
  );
}

export default VolunteerUpdatePanel;
