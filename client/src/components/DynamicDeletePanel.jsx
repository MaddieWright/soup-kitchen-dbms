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

    const [staffOptions, setStaffOptions] = useState([]);
    const [loadingStaffOptions, setLoadingStaffOptions] = useState(false);
    const [newManagerID, setNewManagerID] = useState(null);

    async function loadRows(rel) {
        setLoadingRows(true);
        setRows([]);
        setSelectedPk(null);
        setCascadeInfo(null);
        setDeleteError(null);
        setNewManagerID(null);
        setStaffOptions([]);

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
        setNewManagerID(null);
        setStaffOptions([]);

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

    useEffect(() => {
        async function loadStaffOptions() {
            const needsManagerReassignment =
                (relation?.key === 'volunteer' || relation?.key === 'staff') &&
                cascadeInfo?.blocking &&
                cascadeInfo?.requiresManagerReassignment;

            if (!needsManagerReassignment || !selectedPk) {
                setStaffOptions([]);
                return;
            }

            setLoadingStaffOptions(true);
            try {
                const res = await fetch('/api/staff');
                const data = await res.json();

                if (!data.success) {
                    setStaffOptions([]);
                    return;
                }

                const options = (data.data || [])
                    .map((row) => {
                        const volunteerId =
                            row.volunteerId ?? row.VOLUNTEERID ?? row[0];
                        const fullName =
                            row.fullName ?? row.FULLNAME ?? row[1];
                        const role =
                            row.role ?? row.ROLE ?? row[2];

                        return {
                            value: volunteerId,
                            label: fullName
                                ? `${volunteerId} - ${fullName}${role ? ` (${role})` : ''}`
                                : `${volunteerId}${role ? ` (${role})` : ''}`,
                        };
                    })
                    .filter(option => option.value !== selectedPk);

                setStaffOptions(options);
            } catch {
                setStaffOptions([]);
            } finally {
                setLoadingStaffOptions(false);
            }
        }

        loadStaffOptions();
    }, [relation, cascadeInfo, selectedPk]);

    async function handleDelete() {
        setDeleting(true);
        setDeleteError(null);

        try {
            const needsManagerReassignment =
                (relation?.key === 'volunteer' || relation?.key === 'staff') &&
                cascadeInfo?.blocking &&
                cascadeInfo?.requiresManagerReassignment;

            if (needsManagerReassignment && !newManagerID) {
                setDeleteError('Please choose a staff member to reassign managed shifts to.');
                setDeleting(false);
                return;
            }

            const fetchOptions = {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
            };

            if (relation?.key === 'volunteer' || relation?.key === 'staff') {
                fetchOptions.body = JSON.stringify({
                    newManagerID: newManagerID || null,
                });
            }

            const res = await fetch(relation.deleteEndpoint(selectedPk), fetchOptions);
            const data = await res.json();

            if (data.success) {
                message.success(`${relation.label} deleted.`);
                setModalOpen(false);
                setSelectedPk(null);
                setCascadeInfo(null);
                setDeleteError(null);
                setNewManagerID(null);
                setStaffOptions([]);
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

    const supportsManagerReassignment =
        relation?.key === 'volunteer' || relation?.key === 'staff';

    const showReassignSelect =
        supportsManagerReassignment && cascadeInfo?.requiresManagerReassignment;

    const relationLabelLower = relation?.label?.toLowerCase() || 'record';

    return (
        <Space direction="vertical" style={{ width: '100%' }}>
            <Select
                style={{ width: '100%' }}
                placeholder="Choose a relation to delete from..."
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

            {showReassignSelect && (
                <>
                    <Alert
                        type="error"
                        showIcon
                        message={`This ${relationLabelLower} manages shifts`}
                        description="Reassign those shifts to another staff member before deletion."
                    />

                    <Select
                        style={{ width: '100%' }}
                        placeholder="Select staff member to reassign shifts to"
                        value={newManagerID}
                        onChange={setNewManagerID}
                        loading={loadingStaffOptions}
                        options={staffOptions}
                        notFoundContent={loadingStaffOptions ? 'Loading staff...' : 'No eligible staff members found'}
                    />
                </>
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

            {cascadeInfo && cascadeItems.length === 0 && !showReassignSelect && (
                <Alert type="info" showIcon message="No related records will be affected." />
            )}

            <Button
                danger
                type="primary"
                disabled={!selectedPk || loadingCascade || (showReassignSelect && staffOptions.length === 0)}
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
                okButtonProps={{
                    danger: true,
                    loading: deleting,
                    disabled: showReassignSelect && !newManagerID,
                }}
            >
                <p>Delete <strong>{selectedPk}</strong> from {relation?.label}?</p>

                {cascadeItems.length > 0 && (
                    <p>This will also cascade-delete: {cascadeItems.join(', ')}.</p>
                )}

                {showReassignSelect && (
                    <p>All managed shifts will be reassigned before deletion.</p>
                )}
            </Modal>
        </Space>
    );
}

export default DynamicDeletePanel;