// main page for app 
import { useEffect, useState } from 'react';
import {
    App as AntApp,
    Badge,
    Card,
    Col,
    Layout,
    Row,
    Space,
    Tabs,
    Tag,
    Typography,
    Button,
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
} from '@ant-design/icons';

import PageSection from './components/PageSection';
import Placeholder from './components/Placeholder';
import QueryResultTable from './components/QueryResultTable';
import DynamicInsertForm from './components/DynamicInsertForm';
import DynamicDeletePanel from './components/DynamicDeletePanel';
import DynamicUpdatePanel from './components/DynamicUpdatePanel';

const { Header, Content } = Layout;
const { Title, Text } = Typography;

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

    const [volunteers, setVolunteers] = useState([]);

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

                setVolunteers(normalizedRows);
                print(volunteers)
            } else {
                setVolunteers([]);
            }
        } catch (error) {
            console.error('Failed to fetch volunteers:', error);
            setVolunteers([]);
        }
    }




    useEffect(() => {
        fetchVolunteers();
        checkDbConnection();
    }, []);

    const demoColumns = [
        {
            title: 'Column A',
            dataIndex: 'colA',
            key: 'colA',
        },
        {
            title: 'Column B',
            dataIndex: 'colB',
            key: 'colB',
        },
    ];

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
        <Space orientation="vertical" size={20} style={{ width: '100%' }}>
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
                            style={{ borderRadius: 14 }}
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
                            style={{ borderRadius: 14 }}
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
                            style={{ borderRadius: 14 }}
                        >
                            <DynamicDeletePanel />
                        </Card>
                    </Col>
                </Row>
            </PageSection>
        </Space>
    );


    // all the items in the browse and search tab -> selection, projection, and join. i grouped them this way so we'd only have 1 query results table between all the tabs 
    const browseTab = (
        <Space orientation="vertical" size={20} style={{ width: '100%' }}>
            <PageSection
                title="Browse & Search"
                description="Display and filter records in simple, user-friendly views."
            >
                <Row gutter={[16, 16]}>
                    <Col xs={24} xl={8}>
                        <Card
                            title={
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                    <FilterOutlined />
                                    Selection
                                </span>
                            }
                            style={{ borderRadius: 14 }}
                            bodyStyle={{ padding: 20 }}
                        >
                            <Placeholder
                                title="Selection placeholder"
                                description="Filters and criteria controls will go here."
                            />
                        </Card>
                    </Col>

                    <Col xs={24} xl={8}>
                        <Card
                            title={
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                    <TableOutlined />
                                    Projection
                                </span>
                            }
                            style={{ borderRadius: 14 }}
                            bodyStyle={{ padding: 20 }}
                        >
                            <Placeholder
                                title="Projection placeholder"
                                description="Let users choose which columns to display."
                            />
                        </Card>
                    </Col>

                    <Col xs={24} xl={8}>
                        <Card
                            title={
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                    <PartitionOutlined />
                                    Join
                                </span>
                            }
                            style={{ borderRadius: 14 }}
                            bodyStyle={{ padding: 20 }}
                        >
                            <Placeholder
                                title="Join placeholder"
                                description="Joined multi-table views can be rendered here."
                            />
                        </Card>
                    </Col>
                </Row>

                <Card
                    title={
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                            <TableOutlined />
                            Query Results
                        </span>
                    }
                    style={{ borderRadius: 14, marginTop: 8 }}
                    bodyStyle={{ padding: 20 }}
                >
                    {/*hardcoded to test fetching volunteers for now */}
                    <QueryResultTable
                        columns={[
                            { title: 'Volunteer ID', dataIndex: 'volunteerId', key: 'volunteerId' },
                            { title: 'Full Name', dataIndex: 'fullName', key: 'fullName' },
                            { title: 'Phone', dataIndex: 'phone', key: 'phone' },
                            { title: 'Date Joined', dataIndex: 'dateJoined', key: 'dateJoined' },
                        ]}
                        data={volunteers}
                        emptyMessage="No volunteers found."
                    />
                </Card>
            </PageSection>
        </Space>
    );

    // all the items in the analytics tab -> group by, having, nested, and division. i put them here because they didn't really fit anywhere else. 
    // now that i think of it maybe we need a query results table for this page too 
    // TODO -> add query results table for advanced analytics? 
    // or potentially just combine the browse tab and this one. i think a cute way to fit everything in would be a carousel: https://ant.design/components/carousel 
    const analyticsTab = (
        <Space orientation="vertical" size={20} style={{ width: '100%' }}>
            <PageSection
                title="Advanced Analytics"
                description="More advanced query features for aggregation and relationship-based results."
            >
                <Row gutter={[16, 16]}>
                    <Col xs={24} sm={12} xl={6}>
                        <Card
                            title="Group By"
                            style={{ borderRadius: 14 }}
                            bodyStyle={{ padding: 20 }}
                        >
                            <Placeholder
                                title="Group By placeholder"
                                description="Summary reports grouped by category or role can go here."
                            />
                        </Card>
                    </Col>

                    <Col xs={24} sm={12} xl={6}>
                        <Card
                            title="Having"
                            style={{ borderRadius: 14 }}
                            bodyStyle={{ padding: 20 }}
                        >
                            <Placeholder
                                title="Having placeholder"
                                description="Use this for aggregate filters after grouping."
                            />
                        </Card>
                    </Col>

                    <Col xs={24} sm={12} xl={6}>
                        <Card
                            title="Nested"
                            style={{ borderRadius: 14 }}
                            bodyStyle={{ padding: 20 }}
                        >
                            <Placeholder
                                title="Nested query placeholder"
                                description="Subquery-based views and reports can be placed here."
                            />
                        </Card>
                    </Col>

                    <Col xs={24} sm={12} xl={6}>
                        <Card
                            title="Division"
                            style={{ borderRadius: 14 }}
                            bodyStyle={{ padding: 20 }}
                        >
                            <Placeholder
                                title="Division placeholder"
                                description="Use this for “all required conditions met” style queries."
                            />
                        </Card>
                    </Col>
                </Row>
            </PageSection>
        </Space>
    );

    return (
        <AntApp>
            {/* ALL THE HEADER STUFF  */}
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
                    <Space orientation="vertical" size={20} style={{ width: '100%' }}>
                        <Card
                            style={{
                                borderRadius: 16,
                                boxShadow: '0 6px 18px rgba(0,0,0,0.04)',
                            }}
                            bodyStyle={{ padding: 20 }}
                        >
                            <Row gutter={[16, 16]} align="middle" justify="space-between">
                                <Col xs={24} md={16}>
                                    <Space orientation="vertical" size={4}>
                                        <Title level={4} style={{ margin: 0 }}>
                                            System Status
                                        </Title>
                                        <Text type="secondary">
                                            Live connection status for the soup kitchen backend service.
                                        </Text>
                                    </Space>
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

                        {/* CONTENT FOR THE TABS ETC  */}
                        <Card
                            style={{
                                borderRadius: 16,
                                boxShadow: '0 6px 18px rgba(0,0,0,0.04)',
                            }}
                            bodyStyle={{ padding: 20 }}
                        >
                            <Tabs
                                defaultActiveKey="manage"
                                size="large"
                                items={[
                                    {
                                        key: 'manage',
                                        label: (
                                            <span style={tabLabelStyle}>
                                                <EditOutlined style={{ marginRight: 2 }} />
                                                Manage Records
                                            </span>
                                        ),
                                        children: manageTab,
                                    },
                                    {
                                        key: 'browse',
                                        label: (
                                            <span style={tabLabelStyle}>
                                                <FilterOutlined style={{ marginRight: 2 }} />
                                                Browse & Search
                                            </span>
                                        ),
                                        children: browseTab,
                                    },
                                    {
                                        key: 'analytics',
                                        label: (
                                            <span style={tabLabelStyle}>
                                                <BarChartOutlined style={{ marginRight: 2 }} />
                                                Advanced Analytics
                                            </span>
                                        ),
                                        children: analyticsTab,
                                    },
                                ]}
                            />
                        </Card>
                    </Space>
                </Content>
            </Layout>
        </AntApp>
    );
}

export default App;