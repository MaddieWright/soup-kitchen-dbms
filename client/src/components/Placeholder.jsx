// using this as placeholder for actual forms for later 
import { Button, Empty, Space, Typography } from 'antd';

const { Text } = Typography;

function FeaturePlaceholder({
  title = 'Coming soon',
  description = 'This feature page is set up and ready for forms, filters, tables, or modal triggers.',
  actionLabel,
  onAction,
}) {
  return (
    <div
      style={{
        padding: '28px 20px',
        background: '#fafafa',
        border: '1px solid #f0f0f0',
        borderRadius: 12,
      }}
    >
      <Space orientation="vertical" size={16} style={{ width: '100%' }}>
        <Empty
          description={
            <Space orientation="vertical" size={4}>
              <Text strong>{title}</Text>
              <Text type="secondary">{description}</Text>
            </Space>
          }
        />
        {actionLabel ? (
          <div style={{ textAlign: 'center' }}>
            <Button onClick={onAction}>{actionLabel}</Button>
          </div>
        ) : null}
      </Space>
    </div>
  );
}

export default FeaturePlaceholder;
