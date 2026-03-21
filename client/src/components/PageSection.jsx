import { Card, Space, Typography } from 'antd';

const { Title, Paragraph } = Typography;

// component for keeping consistent page layouts 
function PageSection({ title, description, extra, children }) {
  return (
    <Card
      style={{
        borderRadius: 16,
        boxShadow: '0 6px 18px rgba(0,0,0,0.04)',
      }}
      styles={{ body: { padding: 24 } }}
      extra={extra}
    >
      <Space orientation="vertical" size={20} style={{ width: '100%' }}>
        <div>
          <Title level={4} style={{ marginBottom: 8 }}>
            {title}
          </Title>
          {description ? (
            <Paragraph type="secondary" style={{ marginBottom: 0 }}>
              {description}
            </Paragraph>
          ) : null}
        </div>

        {children}
      </Space>
    </Card>
  );
}

export default PageSection;