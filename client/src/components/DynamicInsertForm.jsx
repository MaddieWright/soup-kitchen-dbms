import { useState } from 'react';
import { Alert, Button, DatePicker, Form, Input, InputNumber, Select, Typography, message } from 'antd';
import { RELATIONS } from '../config/relations';

const { Text } = Typography;

function DynamicInsertForm() {
    const [relation, setRelation] = useState(null);
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    function handleRelationChange(key) {
        setRelation(RELATIONS.find(r => r.key === key) || null);
        setError(null);
        form.resetFields();
    }

    function formatInsertError(serverMessage, currentRelation) {
        const msg = (serverMessage || '').toLowerCase();
         console.log(msg) 
        if (msg.includes('unique constraint') || msg.includes('ora-00001')) {
                  
            if (currentRelation?.key === 'volunteer') {
                return 'A volunteer with that Volunteer ID already exists. Please use a different Volunteer ID.';
            }
            if (currentRelation?.key === 'staff') {
                return 'A staff member with that Volunteer ID already exists. Each volunteer can only appear once in Staff Member.';
            }
            return 'A record with that primary key already exists. Please use a different value.';
        }

        if (msg.includes('cannot insert null') || msg.includes('ora-01400')) {
            return 'A required field is missing. Please fill in all required fields.';
        }

        if (msg.includes('check constraint') || msg.includes('ora-02290')) {
            return 'One of the values entered is invalid. Please check the form fields and try again.';
        }

        if (msg.includes('parent key not found') || msg.includes('ora-02291')) {
            return 'One of the referenced values does not exist. Please check the related ID or role and try again.';
        }

        if (msg.includes('child record found') || msg.includes('ora-02292')) {
            return 'This action cannot be completed because related records still exist.';
        }

        return serverMessage || 'Insert failed.';
    }

    async function handleSubmit(values) {
        if (!relation) return;

        setLoading(true);
        setError(null);

        try {
            const payload = { ...values };

            if (payload.dateJoined) {
                payload.dateJoined = payload.dateJoined.format('YYYY-MM-DD');
            }

            const res = await fetch(relation.insertEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            const data = await res.json();

            if (data.success) {
                message.success(`${relation.label} added successfully.`);
                form.resetFields();
            } else {
                setError(formatInsertError(data.message, relation));
            }
        } catch {
            setError('Server error. Please try again.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
            <Form.Item label="Relation">
                <Select
                    placeholder="Choose a relation to insert into"
                    onChange={handleRelationChange}
                    options={RELATIONS.map(r => ({ value: r.key, label: r.label }))}
                />
            </Form.Item>

            {error && (
                <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />
            )}

            {relation?.insertFields.map(field => (
                <Form.Item
                    key={field.name}
                    name={field.name}
                    label={field.label}
                    rules={field.required ? [{ required: true, message: `${field.label} is required.` }] : []}
                    help={field.fkNote ? <Text type="warning">{field.fkNote}</Text> : undefined}
                >
                    {field.type === 'date' ? (
                        <DatePicker style={{ width: '100%' }} />
                    ) : field.type === 'number' ? (
                        <InputNumber min={0} style={{ width: '100%' }} />
                    ) : (
                        <Input />
                    )}
                </Form.Item>
            ))}

            {relation && (
                <Form.Item style={{ marginBottom: 0 }}>
                    <Button type="primary" htmlType="submit" loading={loading} block>
                        Insert {relation.label}
                    </Button>
                </Form.Item>
            )}
        </Form>
    );
}

export default DynamicInsertForm;