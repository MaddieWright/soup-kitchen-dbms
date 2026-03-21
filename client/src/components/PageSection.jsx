import { Card, Typography } from 'antd';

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
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%' }}>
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
      </div>
    </Card>
  );
}

export default PageSection;