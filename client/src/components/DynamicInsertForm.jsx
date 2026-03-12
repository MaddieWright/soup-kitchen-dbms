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

    async function handleSubmit(values) {
        if (!relation) return;
        setLoading(true);
        setError(null);
        try {
            if (values.dateJoined) {
                values.dateJoined = values.dateJoined.format('YYYY-MM-DD');
            }
            const res = await fetch(relation.insertEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(values),
            });
            const data = await res.json();
            if (data.success) {
                message.success(`${relation.label} added successfully.`);
                form.resetFields();
            } else {
                setError(data.message || 'Insert failed.');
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
