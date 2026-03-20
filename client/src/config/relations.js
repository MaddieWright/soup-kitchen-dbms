// Defines the relations available in the Manage tab.
// Each entry drives the Insert, Update, and Delete panels dynamically.

export const RELATIONS = [
    {
        key: 'volunteer',
        label: 'Volunteer',
        insertEndpoint: '/api/volunteers',
        fetchEndpoint: '/api/volunteers',
        updateEndpoint: (id) => `/api/volunteers/${encodeURIComponent(id)}`,
        deleteEndpoint: (id) => `/api/volunteers/${encodeURIComponent(id)}`,
        normalizeRow: (row) => ({
            pk: row[0],
            label: `${row[0]} — ${row[1]}`,
            fullName: row[1],
            phone: row[2],
        }),
        insertFields: [
            { name: 'volunteerID', label: 'Volunteer ID', required: true },
            { name: 'fullName', label: 'Full Name', required: true },
            { name: 'phone', label: 'Phone' },
            { name: 'dateJoined', label: 'Date Joined', type: 'date' },
        ],
        updateFields: [
            { name: 'fullName', label: 'Full Name', required: true },
            { name: 'phone', label: 'Phone' },
        ],
        getDefaults: (row) => ({ fullName: row.fullName, phone: row.phone }),
       getCascadeInfo: async (id) => {
    const res = await fetch(`/api/volunteers/${encodeURIComponent(id)}/related`);
    const data = await res.json();

    const items = [];
    if (data.staffMember) items.push('1 StaffMember record');
    if (data.works?.length > 0) items.push(`${data.works.length} Works record(s)`);

    const managedShiftCount = data.managedShifts?.length || 0;

    return {
        items,
        blocking: managedShiftCount > 0,
        requiresManagerReassignment: managedShiftCount > 0,
        managedShiftCount,
        message:
            managedShiftCount > 0
                ? `This volunteer manages ${managedShiftCount} shift(s) and must be reassigned before deletion.`
                : null,
    };
},
    },
    {
    key: 'staff',
    label: 'Staff Member',
    insertEndpoint: '/api/staff',
    fetchEndpoint: '/api/staff',
    updateEndpoint: (id) => `/api/staff/${encodeURIComponent(id)}`,
    deleteEndpoint: (id) => `/api/staff/${encodeURIComponent(id)}`,
    normalizeRow: (row) => ({
        pk: row[0],
        label: `${row[0]} — ${row[1]} (${row[2]})`,
        role: row[2],
        salary: row[3],
    }),
    insertFields: [
        {
            name: 'volunteerID',
            label: 'Volunteer ID',
            required: true,
            fkNote: 'Must be an existing Volunteer ID.',
        },
        {
            name: 'role',
            label: 'Role',
            required: true,
            fkNote: 'Must exist in RoleAccess: Manager, Coordinator, Cook, Server, or Inventory.',
        },
        { name: 'salary', label: 'Salary', type: 'number' },
    ],
    updateFields: [
        {
            name: 'role',
            label: 'Role',
            required: true,
            fkNote: 'Must exist in RoleAccess: Manager, Coordinator, Cook, Server, or Inventory.',
        },
        { name: 'salary', label: 'Salary', type: 'number' },
    ],
    getDefaults: (row) => ({ role: row.role, salary: row.salary }),
    getCascadeInfo: async (id) => {
        const res = await fetch(`/api/staff/${encodeURIComponent(id)}/related`);
        const data = await res.json();

        const managedShiftCount = data.managedShifts?.length || 0;

        return {
            items: [],
            blocking: managedShiftCount > 0,
            requiresManagerReassignment: managedShiftCount > 0,
            managedShiftCount,
            message:
                managedShiftCount > 0
                    ? `This staff member manages ${managedShiftCount} shift(s) and must be reassigned before deletion.`
                    : null,
        };
    },
},
    
];
