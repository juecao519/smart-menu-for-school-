const config = require('./config');
const app = require('./app');

app.listen(config.port, () => {
  console.log(`Smart dining backend listening on port ${config.port}`);
});





