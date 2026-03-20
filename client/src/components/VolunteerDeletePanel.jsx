import { useMemo, useState } from 'react';
import { Alert, Button, Modal, Select, Space, Tag, Typography, message } from 'antd';
import { WarningOutlined } from '@ant-design/icons';

const { Text } = Typography;

function VolunteerDeletePanel({ volunteers, onSuccess }) {
  const [selectedId, setSelectedId] = useState(null);
  const [related, setRelated] = useState(null);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newManagerID, setNewManagerID] = useState(undefined);

  async function handleSelect(id) {
    setSelectedId(id);
    setRelated(null);
    setNewManagerID(undefined);
    setLoadingRelated(true);

    try {
      const res = await fetch(`/api/volunteers/${encodeURIComponent(id)}/related`);
      const data = await res.json();
      setRelated(data);
    } catch {
      setRelated({
        staffMember: null,
        works: [],
        managedShifts: []
      });
    } finally {
      setLoadingRelated(false);
    }
  }

  const managedShiftCount = related?.managedShifts?.length || 0;
  const needsReassignment = managedShiftCount > 0;

  async function handleDelete() {
    if (!selectedId) return;

    if (needsReassignment && !newManagerID) {
      message.error('Please choose a replacement manager before deleting this volunteer.');
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch(`/api/volunteers/${encodeURIComponent(selectedId)}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          newManagerID: needsReassignment ? newManagerID : undefined,
        }),
      });

      const data = await res.json();

      if (data.success) {
        message.success(`Volunteer ${selectedId} deleted.`);
        setModalOpen(false);
        setSelectedId(null);
        setRelated(null);
        setNewManagerID(undefined);
        onSuccess?.();
      } else {
        message.error(data.message || 'Delete failed.');
      }
    } catch (err) {
      message.error('Delete failed.');
      console.log(err);
    } finally {
      setDeleting(false);
    }
  }

  const cascadeItems = [];
  if (related?.staffMember) cascadeItems.push('1 StaffMember record');
  if (related?.works?.length > 0) cascadeItems.push(`${related.works.length} Works record(s)`);

  const replacementOptions = useMemo(() => {
    return volunteers
      .filter(v => v.volunteerId !== selectedId)
      .map(v => ({
        value: v.volunteerId,
        label: `${v.volunteerId} — ${v.fullName}`,
      }));
  }, [volunteers, selectedId]);

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Select
        style={{ width: '100%' }}
        placeholder="Select a volunteer to delete"
        onChange={handleSelect}
        value={selectedId}
        loading={loadingRelated}
        options={volunteers.map(v => ({
          value: v.volunteerId,
          label: `${v.volunteerId} — ${v.fullName}`,
        }))}
      />

      {related && cascadeItems.length > 0 && (
        <Alert
          type="warning"
          showIcon
          icon={<WarningOutlined />}
          message="Cascade Delete Warning"
          description={
            <Space direction="vertical" size={4}>
              <Text>Deleting this volunteer will also remove:</Text>
              {cascadeItems.map(item => (
                <Tag color="orange" key={item}>{item}</Tag>
              ))}
            </Space>
          }
        />
      )}

      {related && needsReassignment && (
        <Alert
          type="error"
          showIcon
          message="Shift reassignment required"
          description={
            <Space direction="vertical" size={8} style={{ width: '100%' }}>
              <Text>
                This volunteer manages {managedShiftCount} shift{managedShiftCount === 1 ? '' : 's'}.
                You must choose a replacement manager before deleting them.
              </Text>

              <Select
                style={{ width: '100%' }}
                placeholder="Select replacement manager"
                value={newManagerID}
                onChange={setNewManagerID}
                options={replacementOptions}
              />
            </Space>
          }
        />
      )}

      {related && cascadeItems.length === 0 && !needsReassignment && (
        <Alert type="info" showIcon message="No related records will be affected." />
      )}

      <Button
        danger
        type="primary"
        disabled={!selectedId || loadingRelated}
        onClick={() => setModalOpen(true)}
        block
      >
        Delete Volunteer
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
          disabled: needsReassignment && !newManagerID,
        }}
      >
        <p>
          Delete volunteer <strong>{selectedId}</strong>?
        </p>

        {cascadeItems.length > 0 && (
          <p>This will also cascade-delete: {cascadeItems.join(', ')}.</p>
        )}

        {needsReassignment && (
          <p>
            This volunteer manages {managedShiftCount} shift{managedShiftCount === 1 ? '' : 's'}.
            A replacement manager is required before deletion.
          </p>
        )}
      </Modal>
    </Space>
  );
}

export default VolunteerDeletePanel;