const express = require('express');
const appController = require('./appController');

const loadEnvFile = require('./utils/envUtil');
const envVariables = loadEnvFile('./.env');

const app = express();
const PORT = envVariables.PORT || 65534;

app.use(express.json());
app.use('/api', appController);

app.post('/api/selection', async (req, res) => {
    try {
        const { table, conditions } = req.body;
        
        if (!table || !conditions) {
            return res.status(400).json({ success: false, message: "Missing table or conditions" });
        }

        const result = await appService.executeDynamicSelection(table, conditions);
        
        res.json({ success: true, data: result });
    } catch (error) {
        console.error("Selection Error:", error);
        res.status(400).json({ success: false, message: error.message });
    }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/`);
});

