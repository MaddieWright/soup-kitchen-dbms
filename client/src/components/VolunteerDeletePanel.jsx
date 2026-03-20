import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Modal, Select, Space, Tag, Typography, message } from 'antd';
import { WarningOutlined } from '@ant-design/icons';

const { Text } = Typography;

function VolunteerDeletePanel({ volunteers, onSuccess }) {
  const [selectedId, setSelectedId] = useState(null);
  const [related, setRelated] = useState(null);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [staffOptions, setStaffOptions] = useState([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [newManagerID, setNewManagerID] = useState(undefined);

  async function handleSelect(id) {
    setSelectedId(id);
    setRelated(null);
    setNewManagerID(undefined);
    setLoadingRelated(true);

    try {
      const res = await fetch(`/api/volunteers/${encodeURIComponent(id)}/related`);
      const data = await res.json();

      setRelated({
        staffMember: data.staffMember || null,
        works: data.works || [],
        managedShifts: data.managedShifts || [],
      });
    } catch {
      setRelated({
        staffMember: null,
        works: [],
        managedShifts: [],
      });
    } finally {
      setLoadingRelated(false);
    }
  }

  const managedShiftCount = related?.managedShifts?.length || 0;
  const needsReassignment = managedShiftCount > 0;

  useEffect(() => {
    async function loadStaff() {
      if (!needsReassignment || !selectedId) {
        setStaffOptions([]);
        return;
      }

      setLoadingStaff(true);
      try {
        const res = await fetch('/api/staff');
        const data = await res.json();

        if (!data.success) {
          setStaffOptions([]);
          return;
        }

        const options = (data.data || [])
          .filter(staff => {
            const staffVolunteerId = staff.volunteerId || staff.VOLUNTEERID;
            return staffVolunteerId !== selectedId;
          })
          .map(staff => {
            const staffVolunteerId = staff.volunteerId || staff.VOLUNTEERID;
            const role = staff.role || staff.ROLE;

            const volunteer = volunteers.find(v => {
              const volunteerId = v.volunteerId || v.VOLUNTEERID;
              return volunteerId === staffVolunteerId;
            });

            const fullName =
              volunteer?.fullName ||
              volunteer?.FULLNAME ||
              staff.fullName ||
              staff.FULLNAME ||
              staffVolunteerId;

            return {
              value: staffVolunteerId,
              label: `${staffVolunteerId} — ${fullName}${role ? ` (${role})` : ''}`,
            };
          });

        setStaffOptions(options);
      } catch {
        setStaffOptions([]);
      } finally {
        setLoadingStaff(false);
      }
    }

    loadStaff();
  }, [needsReassignment, selectedId, volunteers]);

  async function handleDelete() {
    if (!selectedId) return;

    if (needsReassignment && !newManagerID) {
      message.error('Please choose a staff member to reassign managed shifts to.');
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
        setStaffOptions([]);
        onSuccess?.();
      } else {
        message.error(data.message || 'Delete failed.');
      }
    } catch {
      message.error('Delete failed.');
    } finally {
      setDeleting(false);
    }
  }

  const cascadeItems = [];
  if (related?.staffMember) cascadeItems.push('1 StaffMember record');
  if (related?.works?.length > 0) cascadeItems.push(`${related.works.length} Works record(s)`);

  const selectedStaffLabel = useMemo(() => {
    return staffOptions.find(option => option.value === newManagerID)?.label;
  }, [staffOptions, newManagerID]);

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Select
        style={{ width: '100%' }}
        placeholder="Select a volunteer to delete"
        onChange={handleSelect}
        value={selectedId}
        loading={loadingRelated}
        options={volunteers.map(v => ({
          value: v.volunteerId || v.VOLUNTEERID,
          label: `${v.volunteerId || v.VOLUNTEERID} — ${v.fullName || v.FULLNAME}`,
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
                Select a staff member below to reassign all managed shifts before deletion.
              </Text>

              <Select
                style={{ width: '100%' }}
                placeholder="Select staff member to reassign shifts to"
                value={newManagerID}
                onChange={setNewManagerID}
                loading={loadingStaff}
                options={staffOptions}
                notFoundContent={loadingStaff ? 'Loading staff...' : 'No eligible staff members found'}
              />

              {!loadingStaff && staffOptions.length === 0 && (
                <Text type="danger">
                  No replacement staff members are available, so this volunteer cannot be deleted right now.
                </Text>
              )}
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
        disabled={!selectedId || loadingRelated || (needsReassignment && staffOptions.length === 0)}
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
          disabled: needsReassignment && (!newManagerID || staffOptions.length === 0),
        }}
      >
        <p>
          Delete volunteer <strong>{selectedId}</strong>?
        </p>

        {cascadeItems.length > 0 && (
          <p>
            This will also cascade-delete: {cascadeItems.join(', ')}.
          </p>
        )}

        {needsReassignment && (
          <p>
            All managed shifts will be reassigned to{' '}
            <strong>{selectedStaffLabel || 'the selected staff member'}</strong> before deletion.
          </p>
        )}
      </Modal>
    </Space>
  );
}

export default VolunteerDeletePanel;