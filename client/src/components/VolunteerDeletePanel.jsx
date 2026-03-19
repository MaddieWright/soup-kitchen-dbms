import { useState } from 'react';
import { Alert, Button, Modal, Select, Space, Tag, Typography, message } from 'antd';
import { WarningOutlined } from '@ant-design/icons';

const { Text } = Typography;

function VolunteerDeletePanel({ volunteers, onSuccess }) {
  const [selectedId, setSelectedId] = useState(null);
  const [related, setRelated] = useState(null);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleSelect(id) {
    setSelectedId(id);
    setRelated(null);
    setLoadingRelated(true);
    try {
      const res = await fetch(`/api/volunteers/${encodeURIComponent(id)}/related`);
      const data = await res.json();
      setRelated(data);
    } catch {
      setRelated({ staffMember: null, works: [] });
    } finally {
      setLoadingRelated(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/volunteers/${encodeURIComponent(selectedId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        message.success(`Volunteer ${selectedId} deleted.`);
        setModalOpen(false);
        setSelectedId(null);
        setRelated(null);
        onSuccess?.();
      } else {
        message.error('Delete failed.');
      }
    } finally {
      setDeleting(false);
    }
  }

  const cascadeItems = [];
  if (related?.staffMember) cascadeItems.push('1 StaffMember record');
  if (related?.works?.length > 0) cascadeItems.push(`${related.works.length} Works record(s)`);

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

      {related && cascadeItems.length === 0 && (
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
        okButtonProps={{ danger: true, loading: deleting }}
      >
        <p>Delete volunteer <strong>{selectedId}</strong>?</p>
        {cascadeItems.length > 0 && (
          <p>This will also cascade-delete: {cascadeItems.join(', ')}.</p>
        )}
      </Modal>
    </Space>
  );
}

export default VolunteerDeletePanel;
