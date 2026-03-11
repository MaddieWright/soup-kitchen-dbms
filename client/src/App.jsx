import { useEffect, useState } from 'react';

function App() {
  const [dbStatus, setDbStatus] = useState('Checking...');
  const [rows, setRows] = useState([]);
  const [resetMsg, setResetMsg] = useState('');
  const [insertMsg, setInsertMsg] = useState('');
  const [updateMsg, setUpdateMsg] = useState('');
  const [countMsg, setCountMsg] = useState('');

  const [insertId, setInsertId] = useState('');
  const [insertName, setInsertName] = useState('');
  const [oldName, setOldName] = useState('');
  const [newName, setNewName] = useState('');

  async function checkDbConnection() {
    try {
      const response = await fetch('/api/check-db-connection');
      const data = await response.json();
      setDbStatus(data.message || 'connected');
    } catch (error) {
      setDbStatus('error');
    }
  }

  async function fetchDemoTable() {
    try {
      const response = await fetch('/api/demotable');
      const data = await response.json();
      setRows(data.data || []);
    } catch (error) {
      console.error('Failed to fetch demotable:', error);
      setRows([]);
    }
  }

  async function handleReset() {
    try {
      const response = await fetch('/api/initiate-demotable', {
        method: 'POST',
      });

      const data = await response.json();

      if (data.success) {
        setResetMsg('Table reset successfully.');
        fetchDemoTable();
      } else {
        setResetMsg('Failed to reset table.');
      }
    } catch (error) {
      setResetMsg('Failed to reset table.');
    }
  }

  async function handleInsert(e) {
    e.preventDefault();

    try {
      const response = await fetch('/api/insert-demotable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: Number(insertId),
          name: insertName,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setInsertMsg('Row inserted successfully.');
        setInsertId('');
        setInsertName('');
        fetchDemoTable();
      } else {
        setInsertMsg('Failed to insert row.');
      }
    } catch (error) {
      setInsertMsg('Failed to insert row.');
    }
  }

  async function handleUpdate(e) {
    e.preventDefault();

    try {
      const response = await fetch('/api/update-name-demotable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldName,
          newName,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setUpdateMsg('Name updated successfully.');
        setOldName('');
        setNewName('');
        fetchDemoTable();
      } else {
        setUpdateMsg('Failed to update name.');
      }
    } catch (error) {
      setUpdateMsg('Failed to update name.');
    }
  }

  async function handleCount() {
    try {
      const response = await fetch('/api/count-demotable');
      const data = await response.json();

      if (data.success) {
        setCountMsg(`Count: ${data.count}`);
      } else {
        setCountMsg('Failed to count rows.');
      }
    } catch (error) {
      setCountMsg('Failed to count rows.');
    }
  }

  useEffect(() => {
    checkDbConnection();
    fetchDemoTable();
  }, []);

  return (
    <div style={{ padding: '2rem', fontFamily: 'Arial, sans-serif' }}>
      <h1>
        Database Connection Status: <span>{dbStatus}</span>
      </h1>

      <br />
      <hr />
      <br />

      <h2>Show Demotable</h2>
      <table border="1" cellPadding="8">
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
          </tr>
        </thead>
        <tbody>
          {rows.length > 0 ? (
            rows.map((row, index) => (
              <tr key={index}>
                <td>{row.ID ?? row.id}</td>
                <td>{row.NAME ?? row.name}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="2">No data</td>
            </tr>
          )}
        </tbody>
      </table>

      <br />
      <hr />
      <br />

      <h2>Reset Demotable</h2>
      <p>If this is the first time running the page, use reset.</p>
      <button onClick={handleReset}>Reset</button>
      <div>{resetMsg}</div>

      <br />
      <hr />
      <br />

      <h2>Insert Values into DemoTable</h2>
      <form onSubmit={handleInsert}>
        ID:{' '}
        <input
          type="number"
          value={insertId}
          onChange={(e) => setInsertId(e.target.value)}
          placeholder="Enter ID"
          required
        />
        <br />
        <br />
        Name:{' '}
        <input
          type="text"
          value={insertName}
          onChange={(e) => setInsertName(e.target.value)}
          placeholder="Enter Name"
          maxLength="20"
        />
        <br />
        <br />
        <button type="submit">Insert</button>
      </form>
      <div>{insertMsg}</div>

      <br />
      <hr />
      <br />

      <h2>Update Name in DemoTable</h2>
      <p>Values are case sensitive.</p>
      <form onSubmit={handleUpdate}>
        Old Name:{' '}
        <input
          type="text"
          value={oldName}
          onChange={(e) => setOldName(e.target.value)}
          placeholder="Enter Old Name"
          required
        />
        <br />
        <br />
        New Name:{' '}
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Enter New Name"
          maxLength="20"
        />
        <br />
        <br />
        <button type="submit">Update</button>
      </form>
      <div>{updateMsg}</div>

      <br />
      <hr />
      <br />

      <h2>Count the Tuples in DemoTable</h2>
      <button onClick={handleCount}>Count</button>
      <br />
      <br />
      <div>{countMsg}</div>
    </div>
  );
}

export default App;