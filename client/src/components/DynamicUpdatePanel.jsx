import { useState } from 'react';
import { Alert, Button, Form, Input, InputNumber, Select, Space, Typography, message } from 'antd';
import { RELATIONS } from '../config/relations';

const { Text } = Typography;

function DynamicUpdatePanel() {
    const [relation, setRelation] = useState(null);
    const [rows, setRows] = useState([]);
    const [selectedPk, setSelectedPk] = useState(null);
    const [loadingRows, setLoadingRows] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [form] = Form.useForm();

    async function loadRows(rel) {
        setLoadingRows(true);
        setRows([]);
        setSelectedPk(null);
        setError(null);
        form.resetFields();
        try {
            const res = await fetch(rel.fetchEndpoint);
            const data = await res.json();
            if (data.success) {
                setRows((data.data || []).map(rel.normalizeRow));
            }
        } finally {
            setLoadingRows(false);
        }
    }

    function handleRelationChange(key) {
        const rel = RELATIONS.find(r => r.key === key) || null;
        setRelation(rel);
        if (rel) loadRows(rel);
    }

    function handleSelectRow(pk) {
        setSelectedPk(pk);
        setError(null);
        const row = rows.find(r => r.pk === pk);
        if (row && relation) {
            form.setFieldsValue(relation.getDefaults(row));
        }
    }

    async function handleSubmit(values) {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(relation.updateEndpoint(selectedPk), {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(values),
            });
            const data = await res.json();
            if (data.success) {
                message.success(`${relation.label} updated successfully.`);
                loadRows(relation);
            } else {
                setError(data.message || 'Update failed.');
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
                placeholder="Choose a relation to update..."
                onChange={handleRelationChange}
                options={RELATIONS.map(r => ({ value: r.key, label: r.label }))}
            />

            {relation && (
                <Select
                    style={{ width: '100%' }}
                    placeholder={`Select a ${relation.label} to edit`}
                    onChange={handleSelectRow}
                    value={selectedPk}
                    loading={loadingRows}
                    options={rows.map(r => ({ value: r.pk, label: r.label }))}
                />
            )}

            {selectedPk && (
                <Form form={form} layout="vertical" onFinish={handleSubmit}>
                    {error && (
                        <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />
                    )}
                    {relation?.updateFields.map(field => (
                        <Form.Item
                            key={field.name}
                            name={field.name}
                            label={field.label}
                            rules={field.required ? [{ required: true, message: `${field.label} is required.` }] : []}
                            help={field.fkNote ? <Text type="warning">{field.fkNote}</Text> : undefined}
                        >
                            {field.type === 'number' ? (
                                <InputNumber min={0} style={{ width: '100%' }} />
                            ) : (
                                <Input />
                            )}
                        </Form.Item>
                    ))}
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

export default DynamicUpdatePanel;
