import { useEffect, useState } from 'react';
import { Alert, Button, Modal, Select, Space, Tag, Typography, message } from 'antd';
import { WarningOutlined } from '@ant-design/icons';
import { RELATIONS } from '../config/relations';

const { Text } = Typography;

function DynamicDeletePanel() {
    const [relation, setRelation] = useState(null);
    const [rows, setRows] = useState([]);
    const [selectedPk, setSelectedPk] = useState(null);
    const [cascadeInfo, setCascadeInfo] = useState(null);
    const [loadingRows, setLoadingRows] = useState(false);
    const [loadingCascade, setLoadingCascade] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState(null);

    async function loadRows(rel) {
        setLoadingRows(true);
        setRows([]);
        setSelectedPk(null);
        setCascadeInfo(null);
        setDeleteError(null);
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

    async function handleSelectRow(pk) {
        setSelectedPk(pk);
        setCascadeInfo(null);
        setDeleteError(null);
        if (relation?.getCascadeInfo) {
            setLoadingCascade(true);
            try {
                const info = await relation.getCascadeInfo(pk);
                setCascadeInfo(info);
            } finally {
                setLoadingCascade(false);
            }
        }
    }

    async function handleDelete() {
        setDeleting(true);
        setDeleteError(null);
        try {
            const res = await fetch(relation.deleteEndpoint(selectedPk), { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                message.success(`${relation.label} deleted.`);
                setModalOpen(false);
                setSelectedPk(null);
                setCascadeInfo(null);
                loadRows(relation);
            } else {
                setDeleteError(data.message || 'Delete failed.');
                setModalOpen(false);
            }
        } finally {
            setDeleting(false);
        }
    }

    const cascadeItems = cascadeInfo?.items || [];
    const isBlocking = cascadeInfo?.blocking;

    return (
        <Space direction="vertical" style={{ width: '100%' }}>
            <Select
                style={{ width: '100%' }}
                placeholder="Choose a relation"
                onChange={handleRelationChange}
                options={RELATIONS.map(r => ({ value: r.key, label: r.label }))}
            />

            {relation && (
                <Select
                    style={{ width: '100%' }}
                    placeholder={`Select a ${relation.label} to delete`}
                    onChange={handleSelectRow}
                    value={selectedPk}
                    loading={loadingRows || loadingCascade}
                    options={rows.map(r => ({ value: r.pk, label: r.label }))}
                />
            )}

            {deleteError && (
                <Alert type="error" showIcon message={deleteError} />
            )}

            {cascadeInfo && cascadeItems.length > 0 && (
                <Alert
                    type="warning"
                    showIcon
                    icon={<WarningOutlined />}
                    message="Cascade Delete Warning"
                    description={
                        <Space direction="vertical" size={4}>
                            <Text>Deleting this record will also remove:</Text>
                            {cascadeItems.map(item => (
                                <Tag color="orange" key={item}>{item}</Tag>
                            ))}
                        </Space>
                    }
                />
            )}

            {cascadeInfo && cascadeItems.length === 0 && (
                <Alert type="info" showIcon message="No related records will be affected." />
            )}

            <Button
                danger
                type="primary"
                disabled={!selectedPk || loadingCascade}
                onClick={() => setModalOpen(true)}
                block
            >
                Delete {relation?.label || 'Record'}
            </Button>

            <Modal
                title="Confirm Delete"
                open={modalOpen}
                onOk={handleDelete}
                onCancel={() => setModalOpen(false)}
                okText="Yes, Delete"
                okButtonProps={{ danger: true, loading: deleting }}
            >
                <p>Delete <strong>{selectedPk}</strong> from {relation?.label}?</p>
                {cascadeItems.length > 0 && (
                    <p>This will also cascade-delete: {cascadeItems.join(', ')}.</p>
                )}
            </Modal>
        </Space>
    );
}

export default DynamicDeletePanel;
