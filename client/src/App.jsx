import { useEffect, useState } from 'react';

import {
    App as AntApp,
    Badge,
    Card,
    Col,
    Empty,
    InputNumber,
    Layout,
    Row,
    Select,
    Space,
    Tabs,
    Tag,
    Typography,
    Button,
    Alert,
    List,
    Input
} from 'antd';
import {
    BarChartOutlined,
    DatabaseOutlined,
    DeleteOutlined,
    EditOutlined,
    FilterOutlined,
    PartitionOutlined,
    PlusCircleOutlined,
    TableOutlined,
    PlusOutlined,
    MinusCircleOutlined,
    UpOutlined,
    DownOutlined
} from '@ant-design/icons';

import PageSection from './components/PageSection';
import QueryResultTable from './components/QueryResultTable';
import DynamicInsertForm from './components/DynamicInsertForm';
import DynamicDeletePanel from './components/DynamicDeletePanel';
import DynamicUpdatePanel from './components/DynamicUpdatePanel';

const { Header, Content } = Layout;
const { Title, Text } = Typography;

const TABLE_SCHEMA = {
    'Volunteer': ['VolunteerID', 'FullName', 'Phone', 'DateJoined'],
    'StaffMember': ['VolunteerID', 'Role', 'Salary'],
    'Shift': ['ShiftID', 'ManagerID', 'StartDate', 'ShiftType', 'LocationAddress'],
    'Works': ['ShiftID', 'VolunteerID', 'StartDate'],
    'Location': ['Address', 'Name', 'Type'],
    'MealService': ['LocationAddress', 'ServiceDate', 'ServiceType', 'MealType', 'Servings']
};

function App() {
    const [dbStatus, setDbStatus] = useState('Checking...');
    const [dbConnected, setDbConnected] = useState(false);

    async function checkDbConnection() {
        try {
            const response = await fetch('/api/check-db-connection');
            const data = await response.json();

            setDbStatus(data.message || 'connected');
            setDbConnected(!!data.success);
        } catch (error) {
            setDbStatus('error');
            setDbConnected(false);
        }
    }

    const volunteerColumns = [
        { title: 'Volunteer ID', dataIndex: 'volunteerId', key: 'volunteerId' },
        { title: 'Full Name', dataIndex: 'fullName', key: 'fullName' },
        { title: 'Phone', dataIndex: 'phone', key: 'phone' },
        { title: 'Date Joined', dataIndex: 'dateJoined', key: 'dateJoined' },
    ];

    const [queryResultColumns, setQueryResultColumns] = useState(volunteerColumns);
    const [queryResultData, setQueryResultData] = useState([]);
    const [queryResultEmpty, setQueryResultEmpty] = useState('No volunteers found.');
    const [queryResultScroll, setQueryResultScroll] = useState(undefined);

    async function fetchVolunteers() {
        try {
            const response = await fetch('/api/volunteers');
            const data = await response.json();

            if (data.success) {
                const normalizedRows = (data.data || []).map((row, index) => ({
                    key: index,
                    volunteerId: row[0],
                    fullName: row[1],
                    phone: row[2],
                    dateJoined: row[3],
                }));

                setQueryResultColumns(volunteerColumns);
                setQueryResultData(normalizedRows);
                setQueryResultEmpty('No volunteers found.');
                setQueryResultScroll(undefined);
            } else {
                setQueryResultData([]);
            }
        } catch (error) {
            console.error('Failed to fetch volunteers:', error);
            setQueryResultData([]);
        }
    }

    const [shiftTypes, setShiftTypes] = useState([]);

    async function fetchShiftTypes() {
        try {
            const res = await fetch('/api/shift-types');
            const data = await res.json();
            if (data.success) setShiftTypes(data.data || []);
        } catch {
            // non-critical, leave empty
        }
    }

    useEffect(() => {
        fetchVolunteers();
        fetchShiftTypes();
        checkDbConnection();
    }, []);

    const tabLabelStyle = {
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
    };

    // all the items in the manage tab -> insert, update and delete. 

    // note that all the components follow the structure of being in a card and then have the placeholder in the card. 
    // i think that when making the actual forms it will be good to follow the same structure to make things clean. 
    // i also chose to group these kinda arbitrarily so feel free to change groupings if it makes more sense 
    const manageTab = (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
            <PageSection
                title="Manage Records"
                description="Create, edit, and remove records from the system."
            >
                <Row gutter={[16, 16]}>
                    <Col xs={24} lg={8}>
                        <Card
                            title={
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                    <PlusCircleOutlined />
                                    Insert
                                </span>
                            }
                            style={{ borderRadius: 14, minHeight: 200 }}
                            styles={{ body: { padding: 20 } }}
                        >
                            <DynamicInsertForm />
                        </Card>
                    </Col>

                    <Col xs={24} lg={8}>
                        <Card
                            title={
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                    <EditOutlined />
                                    Update
                                </span>
                            }
                            style={{ borderRadius: 14, minHeight: 200 }}
                            styles={{ body: { padding: 20 } }}
                        >
                            <DynamicUpdatePanel />
                        </Card>
                    </Col>

                    <Col xs={24} lg={8}>
                        <Card
                            title={
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                    <DeleteOutlined />
                                    Delete
                                </span>
                            }
                            style={{ borderRadius: 14, minHeight: 200 }}
                            styles={{ body: { padding: 20 } }}
                        >
                            <DynamicDeletePanel />
                        </Card>
                    </Col>
                </Row>
            </PageSection>
        </div>
    );


    // Join: Volunteer + Works + Shift by ShiftType
    const [shiftTypeInput, setShiftTypeInput] = useState('');
    const [joinLoading, setJoinLoading] = useState(false);
    const [joinError, setJoinError] = useState(null);
    const [joinRan, setJoinRan] = useState(false);
    const [browseQueryLabel, setBrowseQueryLabel] = useState(null);

    async function fetchVolunteersByShiftType() {
        if (!shiftTypeInput) {
            setJoinError('Please select a shift type.');
            return;
        }
        setJoinLoading(true);
        setJoinError(null);
        setJoinRan(false);
        try {
            const res = await fetch(`/api/join/volunteers-by-shift?shiftType=${encodeURIComponent(shiftTypeInput)}`);
            const data = await res.json();
            if (data.success) {
                const rows = (data.data || []).map((row, i) => ({
                    key: i,
                    volunteerID: row[0],
                    fullName: row[1],
                    phone: row[2],
                    shiftID: row[3],
                    startDate: row[4],
                    shiftType: row[5],
                    locationName: row[6],
                    locationAddress: row[7],
                }));
                setJoinRan(true);
                setBrowseQueryLabel(`Join - Volunteers for shift type: ${shiftTypeInput}`);
                setQueryResultColumns([
                    { title: 'Volunteer ID', dataIndex: 'volunteerID', key: 'volunteerID' },
                    { title: 'Name', dataIndex: 'fullName', key: 'fullName' },
                    { title: 'Phone', dataIndex: 'phone', key: 'phone' },
                    { title: 'Shift ID', dataIndex: 'shiftID', key: 'shiftID' },
                    { title: 'Date', dataIndex: 'startDate', key: 'startDate' },
                    { title: 'Shift Type', dataIndex: 'shiftType', key: 'shiftType' },
                    { title: 'Location Name', dataIndex: 'locationName', key: 'locationName' },
                    { title: 'Location Address', dataIndex: 'locationAddress', key: 'locationAddress' },
                ]);
                setQueryResultData(rows);
                setQueryResultEmpty('No volunteers found for that shift type.');
                setQueryResultScroll({ x: true });
            } else {
                setJoinError(data.message || 'Query failed.');
            }
        } catch {
            setJoinError('Server error.');
        } finally {
            setJoinLoading(false);
        }
    }

    const [selTable, setSelTable] = useState(null);
    const [selConditions, setSelConditions] = useState([]);
    const [selLoading, setSelLoading] = useState(false);
    const [selRan, setSelRan] = useState(false);
    const [selError, setSelError] = useState(null);

    const handleAddCondition = () => { if (selTable) setSelConditions([...selConditions, { column: TABLE_SCHEMA[selTable][0], operator: '=', value: '', connector: 'AND' }]); };
    const handleRemoveCondition = (index) => setSelConditions(selConditions.filter((_, i) => i !== index));
    const handleConditionChange = (index, field, value) => {
        const newConditions = [...selConditions];
        newConditions[index][field] = value;
        setSelConditions(newConditions);
    };

    const handleRunSelection = async () => {
        setSelLoading(true);
        setSelError(null);
        try {
            const res = await fetch('/api/selection', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tableName: selTable, conditions: selConditions })
            });
            const data = await res.json();
            if (data.success) {
                setQueryResultColumns(TABLE_SCHEMA[selTable].map(col => ({ title: col, dataIndex: col, key: col })));
                setQueryResultData((data.data || []).map((row, i) => {
                    const rowObj = { key: i };
                    TABLE_SCHEMA[selTable].forEach((col, j) => { rowObj[col] = row[j]; });
                    return rowObj;
                }));
                setSelRan(true);
                setBrowseQueryLabel(`Selection - ${selTable}${selConditions.length > 0 ? ` (${selConditions.length} condition${selConditions.length > 1 ? 's' : ''})` : ''}`);
            } else {
                setSelError(data.error || 'Query failed.');
            }
        } catch (e) {
            setSelError('An unexpected error occurred.');
        } finally { setSelLoading(false); }
    };

    const [projTable, setProjTable] = useState(null);
    const [projAttributes, setProjAttributes] = useState([]);
    const [projLoading, setProjLoading] = useState(false);
    const [projRan, setProjRan] = useState(false);
    const [projError, setProjError] = useState(null);

    useEffect(() => { if (projTable) setProjAttributes([...TABLE_SCHEMA[projTable]]); else setProjAttributes([]); }, [projTable]);

    const moveProjItem = (index, direction) => {
        const newOrder = [...projAttributes];
        const swapIndex = direction === 'UP' ? index - 1 : index + 1;
        [newOrder[index], newOrder[swapIndex]] = [newOrder[swapIndex], newOrder[index]];
        setProjAttributes(newOrder);
    };
    
    const toggleProjItem = (col) => projAttributes.includes(col) ? setProjAttributes(projAttributes.filter(a => a !== col)) : setProjAttributes([...projAttributes, col]);

    const handleRunProjection = async () => {
        setProjLoading(true);
        setProjError(null);
        try {
            const res = await fetch('/api/projection', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tableName: projTable, attributes: projAttributes })
            });
            const data = await res.json();
            if (data.success) {
                setQueryResultColumns(projAttributes.map(col => ({ title: col, dataIndex: col, key: col })));
                setQueryResultData((data.data || []).map((row, i) => {
                    const rowObj = { key: i };
                    projAttributes.forEach((col, j) => { rowObj[col] = row[j]; });
                    return rowObj;
                }));
                setProjRan(true);
                setBrowseQueryLabel(`Projection - ${projTable} (${projAttributes.length} column${projAttributes.length !== 1 ? 's' : ''})`);
            } else {
                setProjError(data.error || 'Query failed.');
            }
        } catch (e) {
            setProjError('An unexpected error occurred.');
        } finally { setProjLoading(false); }
    };

// all the items in the browse and search tab -> selection, projection, and join. i grouped them this way so we'd only have 1 query results table between all the tabs
const browseTab = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
        <PageSection
            title="Browse & Search"
            description="Display and filter records in simple, user-friendly views."
        >
            <Row gutter={[16, 16]}>

                <Col xs={24} xl={8} style={{ display: 'flex' }}>
                    <Card
                        title={
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                <FilterOutlined />
                                Selection
                            </span>
                        }
                        style={{ borderRadius: 14, width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}
                        styles={{ body: { padding: 20, display: 'flex', flexDirection: 'column', flex: 1 } }}
                    >
                        <div style={{ flex: 1 }}>
                            <Text type="secondary" style={{ display: 'block', marginBottom: 12, minHeight: 44 }}>
                                Filter rows from a table using one or more field conditions.
                            </Text>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <Select value={selTable || undefined} placeholder="Choose a relation to filter..." onChange={(val) => { setSelTable(val); setSelConditions([]); }} style={{ width: '100%' }}>
                                    {Object.keys(TABLE_SCHEMA).map(t => <Select.Option key={t} value={t}>{t}</Select.Option>)}
                                </Select>
                                {selConditions.map((cond, index) => (
                                    <div key={index} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', background: '#fafafa', padding: 8, borderRadius: 8 }}>
                                        <Select size="small" value={cond.column} onChange={(val) => handleConditionChange(index, 'column', val)} style={{ width: 100 }}>
                                            {TABLE_SCHEMA[selTable].map(col => <Select.Option key={col} value={col}>{col}</Select.Option>)}
                                        </Select>
                                        <Select size="small" value={cond.operator} onChange={(val) => handleConditionChange(index, 'operator', val)} style={{ width: 60 }}>
                                            {['=', '!=', '>', '<', '>=', '<=', 'LIKE'].map(op => <Select.Option key={op} value={op}>{op}</Select.Option>)}
                                        </Select>
                                        <Input size="small" value={cond.value} onChange={(e) => handleConditionChange(index, 'value', e.target.value)} placeholder="Value" style={{ width: 80, flex: 1 }} />
                                        <MinusCircleOutlined onClick={() => handleRemoveCondition(index)} style={{ color: 'red', marginTop: 6 }} />
                                        {index < selConditions.length - 1 && (
                                            <Select size="small" value={cond.connector} onChange={(val) => handleConditionChange(index, 'connector', val)} style={{ width: 70 }}>
                                                <Select.Option value="AND">AND</Select.Option><Select.Option value="OR">OR</Select.Option>
                                            </Select>
                                        )}
                                    </div>
                                ))}
                                <Button type="dashed" size="small" onClick={handleAddCondition} icon={<PlusOutlined />}>Add Condition</Button>
                            </div>
                        </div>
                        <div style={{ minHeight: 40, marginTop: 8, marginBottom: 8 }}>
                            {selError && <Alert type="error" showIcon message={selError} />}
                            {selRan && !selError && <Text type="success">Results updated in the table below.</Text>}
                        </div>
                        <Button type="primary" block loading={selLoading} onClick={handleRunSelection}>Run Query</Button>
                    </Card>
                </Col>

                <Col xs={24} xl={8} style={{ display: 'flex' }}>
                    <Card
                        title={
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                <TableOutlined />
                                Projection
                            </span>
                        }
                        style={{ borderRadius: 14, width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}
                        styles={{ body: { padding: 20, display: 'flex', flexDirection: 'column', flex: 1 } }}
                    >
                        <div style={{ flex: 1 }}>
                            <Text type="secondary" style={{ display: 'block', marginBottom: 12, minHeight: 44 }}>
                                Choose and reorder which columns to show in the results.
                            </Text>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <Select value={projTable || undefined} placeholder="Choose a relation to project..." onChange={setProjTable} style={{ width: '100%' }}>
                                    {Object.keys(TABLE_SCHEMA).map(t => <Select.Option key={t} value={t}>{t}</Select.Option>)}
                                </Select>
                                {projTable && <>
                                    <List
                                        size="small"
                                        bordered
                                        dataSource={projAttributes}
                                        renderItem={(item, index) => (
                                            <List.Item
                                                actions={[
                                                    <Button size="small" icon={<UpOutlined />} disabled={index === 0} onClick={() => moveProjItem(index, 'UP')} />,
                                                    <Button size="small" icon={<DownOutlined />} disabled={index === projAttributes.length - 1} onClick={() => moveProjItem(index, 'DOWN')} />,
                                                    <Button size="small" danger icon={<MinusCircleOutlined />} onClick={() => toggleProjItem(item)} />
                                                ]}
                                            >
                                                {item}
                                            </List.Item>
                                        )}
                                    />
                                    <Space style={{ flexWrap: 'wrap' }}>
                                        {TABLE_SCHEMA[projTable].filter(col => !projAttributes.includes(col)).map(col => (
                                            <Button key={col} size="small" type="dashed" onClick={() => toggleProjItem(col)}>+ {col}</Button>
                                        ))}
                                    </Space>
                                </>}
                            </div>
                        </div>
                        <div style={{ minHeight: 40, marginTop: 8, marginBottom: 8 }}>
                            {projError && <Alert type="error" showIcon message={projError} />}
                            {projRan && !projError && <Text type="success">Results updated in the table below.</Text>}
                        </div>
                        <Button type="primary" block loading={projLoading} onClick={handleRunProjection}>Run Query</Button>
                    </Card>
                </Col>

                <Col xs={24} xl={8} style={{ display: 'flex' }}>
                    <Card
                        title={
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                <PartitionOutlined />
                                Join
                            </span>
                        }
                        style={{ borderRadius: 14, width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}
                        styles={{ body: { padding: 20, display: 'flex', flexDirection: 'column', flex: 1 } }}
                    >
                        <div style={{ flex: 1 }}>
                            <Text type="secondary" style={{ display: 'block', marginBottom: 12, minHeight: 44 }}>
                                Find volunteers and their shifts, filtered by shift type.
                            </Text>
                            <Select
                                placeholder="Select a shift type"
                                value={shiftTypeInput || undefined}
                                onChange={(val) => setShiftTypeInput(val)}
                                options={shiftTypes.map(t => ({ value: t, label: t }))}
                                style={{ width: '100%' }}
                                allowClear
                            />
                        </div>
                        <div style={{ minHeight: 40, marginTop: 8, marginBottom: 8 }}>
                            {joinError && <Alert type="error" showIcon message={joinError} />}
                            {joinRan && !joinError && <Text type="success">Results updated in the table below.</Text>}
                        </div>
                        <Button
                            type="primary"
                            block
                            loading={joinLoading}
                            onClick={fetchVolunteersByShiftType}
                        >
                            Run Query
                        </Button>
                    </Card>
                </Col>
            </Row>

            <Card
                title={
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <TableOutlined />
                        {browseQueryLabel ? `Results: ${browseQueryLabel}` : 'All Volunteers'}
                    </span>
                }
                extra={
                    <Text type="secondary" style={{ fontSize: 12 }}>
                        {(joinRan || selRan || projRan)
                            ? 'Showing results from the last query run above.'
                            : 'Showing all volunteers by default - run a query above to filter results.'}
                    </Text>
                }
                style={{ borderRadius: 14, marginTop: 8 }}
                styles={{ body: { padding: 20 } }}
            >
                {(joinRan || selRan || projRan) && queryResultData.length === 0 ? (
                    <Alert
                        type="info"
                        showIcon
                        message="No results"
                        description={queryResultEmpty}
                    />
                ) : (
                    <QueryResultTable
                        columns={queryResultColumns}
                        data={queryResultData}
                        emptyMessage={queryResultEmpty}
                        scroll={queryResultScroll}
                    />
                )}
            </Card>
        </PageSection>
    </div>
);

    // Shared analytics results panel state
    const [analyticsResult, setAnalyticsResult] = useState(null); // null = no query run yet
    const [analyticsLastRan, setAnalyticsLastRan] = useState(null);

    const [salaryByRoleLoading, setSalaryByRoleLoading] = useState(false);
    const [salaryByRoleError, setSalaryByRoleError] = useState(null);

    async function fetchSalaryByRole() {
        setSalaryByRoleLoading(true);
        setSalaryByRoleError(null);
        setAnalyticsLastRan(null);
        try {
            const res = await fetch('/api/analytics/donations-by-donor');
            const data = await res.json();
            if (data.success) {
                setAnalyticsLastRan('groupby');
                setAnalyticsResult({
                    label: 'Group By - Donations per Donor',
                    columns: [
                        { title: 'Donor Name', dataIndex: 'donorName', key: 'donorName' },
                        { title: '# Donations', dataIndex: 'donationCount', key: 'donationCount' },
                        { title: 'Total Value ($)', dataIndex: 'totalValue', key: 'totalValue' },
                        { title: 'Avg Value ($)', dataIndex: 'avgValue', key: 'avgValue' },
                    ],
                    rows: (data.data || []).map((row, i) => ({
                        key: i,
                        donorName: row[0],
                        donationCount: row[1],
                        totalValue: row[2] != null ? row[2] : '-',
                        avgValue: row[3] != null ? row[3] : '-',
                    })),
                    emptyMessage: 'No donations found.',
                    scroll: { x: true },
                });
            } else {
                setSalaryByRoleError(data.message || 'Query failed.');
            }
        } catch {
            setSalaryByRoleError('Server error.');
        } finally {
            setSalaryByRoleLoading(false);
        }
    }

    const [minStaffCount, setMinStaffCount] = useState(1);
    const [rolesMinStaffLoading, setRolesMinStaffLoading] = useState(false);
    const [rolesMinStaffError, setRolesMinStaffError] = useState(null);

    async function fetchRolesMinStaff() {
        setRolesMinStaffLoading(true);
        setRolesMinStaffError(null);
        setAnalyticsLastRan(null);
        try {
            const res = await fetch(`/api/analytics/roles-min-staff?minCount=${minStaffCount}`);
            const data = await res.json();
            if (data.success) {
                setAnalyticsLastRan('having');
                setAnalyticsResult({
                    label: `Having - Roles with At Least ${minStaffCount} Staff`,
                    columns: [
                        { title: 'Role', dataIndex: 'role', key: 'role' },
                        { title: '# Staff', dataIndex: 'staffCount', key: 'staffCount' },
                        { title: 'Avg Salary', dataIndex: 'avgSalary', key: 'avgSalary' },
                    ],
                    rows: (data.data || []).map((row, i) => ({
                        key: i,
                        role: row[0],
                        staffCount: row[1],
                        avgSalary: row[2] != null ? row[2] : '-',
                    })),
                    emptyMessage: 'No roles match this filter.',
                });
            } else {
                setRolesMinStaffError(data.message || 'Query failed.');
            }
        } catch {
            setRolesMinStaffError('Server error.');
        } finally {
            setRolesMinStaffLoading(false);
        }
    }

    const [nestedAboveAvgLoading, setNestedAboveAvgLoading] = useState(false);
    const [nestedAboveAvgError, setNestedAboveAvgError] = useState(null);

    async function fetchNestedAboveAvg() {
        setNestedAboveAvgLoading(true);
        setNestedAboveAvgError(null);
        setAnalyticsLastRan(null);
        try {
            const res = await fetch('/api/analytics/locations-above-avg-servings');
            const data = await res.json();
            if (data.success) {
                setAnalyticsLastRan('nested');
                setAnalyticsResult({
                    label: 'Nested Aggregation - Locations Above Overall Avg Servings',
                    columns: [
                        { title: 'Location Address', dataIndex: 'locationAddress', key: 'locationAddress' },
                        { title: '# Services', dataIndex: 'serviceCount', key: 'serviceCount' },
                        { title: 'Avg Servings', dataIndex: 'avgServings', key: 'avgServings' },
                    ],
                    rows: (data.data || []).map((row, i) => ({
                        key: i,
                        locationAddress: row[0],
                        serviceCount: row[1],
                        avgServings: row[2] != null ? row[2] : '-',
                    })),
                    emptyMessage: 'No locations above the average servings.',
                });
            } else {
                setNestedAboveAvgError(data.message || 'Query failed.');
            }
        } catch {
            setNestedAboveAvgError('Server error.');
        } finally {
            setNestedAboveAvgLoading(false);
        }
    }

    const [divisionLoading, setDivisionLoading] = useState(false);
    const [divisionError, setDivisionError] = useState(null);

    async function fetchDivisionAllShiftTypes() {
        setDivisionLoading(true);
        setDivisionError(null);
        setAnalyticsLastRan(null);
        try {
            const res = await fetch('/api/analytics/division-all-shift-types');
            const data = await res.json();
            if (data.success) {
                setAnalyticsLastRan('division');
                setAnalyticsResult({
                    label: 'Division - Volunteers Who Worked Every Shift Type',
                    columns: [
                        { title: 'Volunteer ID', dataIndex: 'volunteerID', key: 'volunteerID' },
                        { title: 'Name', dataIndex: 'fullName', key: 'fullName' },
                    ],
                    rows: (data.data || []).map((row, i) => ({
                        key: i,
                        volunteerID: row[0],
                        fullName: row[1],
                    })),
                    emptyMessage: 'No volunteers have worked every shift type.',
                });
            } else {
                setDivisionError(data.message || 'Query failed.');
            }
        } catch {
            setDivisionError('Server error.');
        } finally {
            setDivisionLoading(false);
        }
    }

    // all the items in the analytics tab -> group by, having, nested, and division.
    const analyticsTab = (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
            <PageSection
                title="Advanced Analytics"
                description="Select a query type, configure any inputs, then run it. Results appear in the panel below."
            >
                {/* Query selector cards - compact, no inline results */}
                <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                    <Col xs={24} sm={12} xl={6} style={{ display: 'flex' }}>
                        <Card
                            title="Group By"
                            style={{ borderRadius: 14, width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}
                            styles={{ body: { padding: 16, display: 'flex', flexDirection: 'column', flex: 1 } }}
                        >
                            <div style={{ flex: 1 }}>
                                <Text type="secondary" style={{ display: 'block', fontSize: 12, marginBottom: 8 }}>
                                    Total and average donation value per donor.
                                </Text>
                            </div>
                            <div style={{ minHeight: 40, marginBottom: 8 }}>
                                {salaryByRoleError && <Alert type="error" showIcon message={salaryByRoleError} />}
                                {analyticsLastRan === 'groupby' && !salaryByRoleError && <Text type="success">Results updated in the table below.</Text>}
                            </div>
                            <Button type="primary" block loading={salaryByRoleLoading} onClick={fetchSalaryByRole}>
                                Run Query
                            </Button>
                        </Card>
                    </Col>

                    <Col xs={24} sm={12} xl={6} style={{ display: 'flex' }}>
                        <Card
                            title="Having"
                            style={{ borderRadius: 14, width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}
                            styles={{ body: { padding: 16, display: 'flex', flexDirection: 'column', flex: 1 } }}
                        >
                            <div style={{ flex: 1 }}>
                                <Text type="secondary" style={{ display: 'block', fontSize: 12, marginBottom: 8 }}>
                                    Roles that have at least N staff members.
                                </Text>
                                <Space>
                                    <Text style={{ fontSize: 12 }}>Min staff:</Text>
                                    <InputNumber
                                        min={1}
                                        value={minStaffCount}
                                        onChange={(val) => setMinStaffCount(val || 1)}
                                        style={{ width: 64 }}
                                        size="small"
                                    />
                                </Space>
                            </div>
                            <div style={{ minHeight: 40, marginBottom: 8 }}>
                                {rolesMinStaffError && <Alert type="error" showIcon message={rolesMinStaffError} />}
                                {analyticsLastRan === 'having' && !rolesMinStaffError && <Text type="success">Results updated in the table below.</Text>}
                            </div>
                            <Button type="primary" block loading={rolesMinStaffLoading} onClick={fetchRolesMinStaff}>
                                Run Query
                            </Button>
                        </Card>
                    </Col>

                    <Col xs={24} sm={12} xl={6} style={{ display: 'flex' }}>
                        <Card
                            title="Nested Aggregation"
                            style={{ borderRadius: 14, width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}
                            styles={{ body: { padding: 16, display: 'flex', flexDirection: 'column', flex: 1 } }}
                        >
                            <div style={{ flex: 1 }}>
                                <Text type="secondary" style={{ display: 'block', fontSize: 12, marginBottom: 8 }}>
                                    Locations whose avg meal servings exceed the overall avg across all services.
                                </Text>
                            </div>
                            <div style={{ minHeight: 40, marginBottom: 8 }}>
                                {nestedAboveAvgError && <Alert type="error" showIcon message={nestedAboveAvgError} />}
                                {analyticsLastRan === 'nested' && !nestedAboveAvgError && <Text type="success">Results updated in the table below.</Text>}
                            </div>
                            <Button type="primary" block loading={nestedAboveAvgLoading} onClick={fetchNestedAboveAvg}>
                                Run Query
                            </Button>
                        </Card>
                    </Col>

                    <Col xs={24} sm={12} xl={6} style={{ display: 'flex' }}>
                        <Card
                            title="Division"
                            style={{ borderRadius: 14, width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}
                            styles={{ body: { padding: 16, display: 'flex', flexDirection: 'column', flex: 1 } }}
                        >
                            <div style={{ flex: 1 }}>
                                <Text type="secondary" style={{ display: 'block', fontSize: 12, marginBottom: 8 }}>
                                    Volunteers who have worked every shift type in the system.
                                </Text>
                            </div>
                            <div style={{ minHeight: 40, marginBottom: 8 }}>
                                {divisionError && <Alert type="error" showIcon message={divisionError} />}
                                {analyticsLastRan === 'division' && !divisionError && <Text type="success">Results updated in the table below.</Text>}
                            </div>
                            <Button type="primary" block loading={divisionLoading} onClick={fetchDivisionAllShiftTypes}>
                                Run Query
                            </Button>
                        </Card>
                    </Col>
                </Row>

                {/* Shared results panel */}
                <Card
                    title={
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                            <TableOutlined />
                            {analyticsResult ? `Results: ${analyticsResult.label}` : 'Query Results'}
                        </span>
                    }
                    style={{ borderRadius: 14 }}
                    styles={{ body: { padding: 20 } }}
                >
                    {analyticsResult ? (
                        analyticsResult.rows.length === 0 ? (
                            <Alert
                                type="info"
                                showIcon
                                message="No results"
                                description={analyticsResult.emptyMessage}
                            />
                        ) : (
                            <QueryResultTable
                                columns={analyticsResult.columns}
                                data={analyticsResult.rows}
                                emptyMessage={analyticsResult.emptyMessage}
                                scroll={analyticsResult.scroll}
                            />
                        )
                    ) : (
                        <Empty description="Run a query above to see results here." />
                    )}
                </Card>
            </PageSection>
        </div>
    );

    return (
        <AntApp>
            <Layout style={{ minHeight: '100vh', background: '#f5f7fb' }}>
                <Header
                    style={{
                        background: '#001529',
                        display: 'flex',
                        alignItems: 'center',
                        padding: '0 28px',
                        boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
                    }}
                >
                    <Space size={12} align="center">
                        <DatabaseOutlined style={{ color: '#fff', fontSize: 22 }} />
                        <Title level={3} style={{ color: '#fff', margin: 0 }}>
                            Soup Kitchen
                        </Title>
                    </Space>
                </Header>

                <Content style={{ padding: '28px 24px 40px', width: '100%' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
                        <Card
                            style={{
                                borderRadius: 16,
                                boxShadow: '0 6px 18px rgba(0,0,0,0.04)',
                            }}
                            styles={{ body: { padding: 20 } }}
                        >
                            <Row gutter={[16, 16]} align="middle" justify="space-between">
                                <Col xs={24} md={16}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                        <Title level={4} style={{ margin: 0 }}>
                                            System Status
                                        </Title>
                                        <Text type="secondary">
                                            Live connection status for the soup kitchen backend service.
                                        </Text>
                                    </div>
                                </Col>

                                <Col xs={24} md="auto">
                                    <Space size={12} wrap>
                                        <Badge
                                            status={dbConnected ? 'success' : 'error'}
                                            text={dbConnected ? 'Connected' : 'Not connected'}
                                        />
                                        <Tag color={dbConnected ? 'green' : 'red'} style={{ marginInlineEnd: 0 }}>
                                            {dbStatus}
                                        </Tag>
                                    </Space>
                                </Col>
                            </Row>
                        </Card>

                        <Card
                            style={{
                                borderRadius: 16,
                                boxShadow: '0 6px 18px rgba(0,0,0,0.04)',
                            }}
                            styles={{ body: { padding: 20 } }}
                        >
                            <Tabs
                                defaultActiveKey="manage"
                                size="large"
                                items={[
                                    {
                                        key: 'manage',
                                        label: (
                                            <span style={tabLabelStyle}>
                                                <EditOutlined />
                                                Manage Records
                                            </span>
                                        ),
                                        children: manageTab,
                                    },
                                    {
                                        key: 'browse',
                                        label: (
                                            <span style={tabLabelStyle}>
                                                <FilterOutlined />
                                                Browse & Search
                                            </span>
                                        ),
                                        children: browseTab,
                                    },
                                    {
                                        key: 'analytics',
                                        label: (
                                            <span style={tabLabelStyle}>
                                                <BarChartOutlined />
                                                Advanced Analytics
                                            </span>
                                        ),
                                        children: analyticsTab,
                                    },
                                ]}
                            />
                        </Card>
                    </div>
                </Content>
            </Layout>
        </AntApp>
    );
}

export default App;