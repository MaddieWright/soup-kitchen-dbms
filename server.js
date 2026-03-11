const express = require('express');
const path = require('path');
const appController = require('./appController');

const loadEnvFile = require('./utils/envUtil');
const envVariables = loadEnvFile('./.env');

const app = express();
const PORT = envVariables.PORT || 65534;

app.use(express.json());

app.use('/api', appController);

const reactBuildPath = path.join(__dirname, 'client', 'dist');
app.use(express.static(reactBuildPath));

app.get('*', (req, res) => {
  res.sendFile(path.join(reactBuildPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/`);
});