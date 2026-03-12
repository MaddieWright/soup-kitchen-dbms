// database logic layer, which talks directly to oracle. 
// tests DB connection, etc. 
const oracledb = require('oracledb');
const loadEnvFile = require('./utils/envUtil');

const envVariables = loadEnvFile('./.env');

// Database configuration setup. Ensure your .env file has the required database credentials.
const dbConfig = {
    user: envVariables.ORACLE_USER,
    password: envVariables.ORACLE_PASS,
    connectString: `${envVariables.ORACLE_HOST}:${envVariables.ORACLE_PORT}/${envVariables.ORACLE_DBNAME}`,
    poolMin: 1,
    poolMax: 3,
    poolIncrement: 1,
    poolTimeout: 60
};

// initialize connection pool
async function initializeConnectionPool() {
    try {
        await oracledb.createPool(dbConfig);
        console.log('Connection pool started');
    } catch (err) {
        console.error('Initialization error: ' + err.message);
    }
}

async function closePoolAndExit() {
    console.log('\nTerminating');
    try {
        await oracledb.getPool().close(10); // 10 seconds grace period for connections to finish
        console.log('Pool closed');
        process.exit(0);
    } catch (err) {
        console.error(err.message);
        process.exit(1);
    }
}

initializeConnectionPool();

process
    .once('SIGTERM', closePoolAndExit)
    .once('SIGINT', closePoolAndExit);


// ----------------------------------------------------------
// Wrapper to manage OracleDB actions, simplifying connection handling.
async function withOracleDB(action) {
    let connection;
    try {
        connection = await oracledb.getConnection(); // Gets a connection from the default pool 
        return await action(connection);
    } catch (err) {
        console.error(err);
        throw err;
    } finally {
        if (connection) {
            try {
                await connection.close();
            } catch (err) {
                console.error(err);
            }
        }
    }
}


// ----------------------------------------------------------
// Core functions for database operations
// Modify these functions, especially the SQL queries, based on your project's requirements and design.
async function testOracleConnection() {
    return await withOracleDB(async (connection) => {
        return true;
    }).catch(() => {
        return false;
    });
}

async function fetchDemotableFromDb() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute('SELECT * FROM DEMOTABLE');
        return result.rows;
    }).catch(() => {
        return [];
    });
}

async function initiateDemotable() {
    return await withOracleDB(async (connection) => {
        try {
            await connection.execute(`DROP TABLE DEMOTABLE`);
        } catch(err) {
            console.log('Table might not exist, proceeding to create...');
        }

        const result = await connection.execute(`
            CREATE TABLE DEMOTABLE (
                id NUMBER PRIMARY KEY,
                name VARCHAR2(20)
            )
        `);
        return true;
    }).catch(() => {
        return false;
    });
}

async function insertDemotable(id, name) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `INSERT INTO DEMOTABLE (id, name) VALUES (:id, :name)`,
            [id, name],
            { autoCommit: true }
        );

        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => {
        return false;
    });
}

async function updateNameDemotable(oldName, newName) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `UPDATE DEMOTABLE SET name=:newName where name=:oldName`,
            [newName, oldName],
            { autoCommit: true }
        );

        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => {
        return false;
    });
}

async function countDemotable() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute('SELECT Count(*) FROM DEMOTABLE');
        return result.rows[0][0];
    }).catch(() => {
        return -1;
    });
}

async function fetchVolunteers() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(`
            SELECT VolunteerID, FullName, Phone, DateJoined
            FROM Volunteer
            ORDER BY FullName
        `);

        return result.rows;
    }).catch((err) => {
        console.error(err);
        return [];
    });
}
module.exports = {
    testOracleConnection,
    fetchDemotableFromDb,
    initiateDemotable, 
    insertDemotable, 
    updateNameDemotable, 
    countDemotable, 
    fetchVolunteers,
}

function mapOracleError(err) {
    if (!err || !err.errorNum) {
        return err.message || "An unknown database error occurred.";
    }

    switch (err.errorNum) {
        case 1: 
            return "Duplicate entry: This record already exists in the system.";
        case 1400: 
            return "Missing information: Please ensure all required fields are filled out.";
        case 2290: 
            return "Invalid input: The data provided does not meet system requirements.";
        case 2291: 
            return "Missing reference: The related record (e.g., Volunteer, Location, or Donor) does not exist.";
        case 2292: 
            return "Cannot delete: This item is currently being used elsewhere (e.g., linked to an active meal service).";
        case 904: 
            return "System error: A query attempted to access an invalid column.";
        default:
            return `Database Error: ${err.message}`; 
    }
}

async function executeQuery(sql, binds = [], options = { autoCommit: true }) {
    return await withOracleDB(async (connection) => {
        try {
            const result = await connection.execute(sql, binds, options);
            
            return { 
                success: true, 
                data: result 
            };
        } catch (err) {

            console.error(`[DB Error ${err.errorNum}]: ${err.message}`);
            
            return { 
                success: false, 
                message: mapOracleError(err) 
            };
        }
    });
}

async function insertDemotable(id, name) {
    const sql = `INSERT INTO DEMOTABLE (id, name) VALUES (:id, :name)`;
    const binds = [id, name];
    

    const response = await executeQuery(sql, binds);

    if (response.success) {
        return { success: true, rowsAffected: response.data.rowsAffected };
    } else {

        return { success: false, error: response.message };
    }
};