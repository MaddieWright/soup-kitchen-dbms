// use to render query results 

import { Empty, Table, Typography } from 'antd';

const { Text } = Typography;

function QueryResultTable({
  columns = [],
  data = [],
  rowKey = 'key',
  emptyMessage = 'No results to display yet.',
  loading = false,
  size = 'small',
  scroll,
}) {
  const normalizedData = data.map((row, index) => ({
    key: row?.key ?? index,
    ...row,
  }));

  // if res is empty 
  if (!data || data.length === 0) {
    return (
      <div
        style={{
          padding: '32px 16px',
          background: '#fafafa',
          border: '1px solid #f0f0f0',
          borderRadius: 12,
        }}
      >
        <Empty
          description={
            <Text type="secondary">{emptyMessage}</Text>
          }
        />
      </div>
    );
  }

  // otherwise we want to return a table with all the results. pass in the fields in the correct format (i.e collect column names, data, etc.)
  return (
    <Table
      columns={columns}
      dataSource={normalizedData}
      rowKey={rowKey}
      loading={loading}
      pagination={{ pageSize: 8, showSizeChanger: false }}
      size={size}
      scroll={scroll}
      bordered
    />
  );
}

export default QueryResultTable;