console.log('Starting test...');
console.log('process.versions.electron:', process.versions.electron);
console.log('process.type:', process.type);

try {
  const electron = require('electron');
  console.log('electron type:', typeof electron);
  console.log('electron:', electron);
  
  if (typeof electron === 'object' && electron.app) {
    console.log('electron.app:', electron.app);
    console.log('App is ready:', electron.app.isReady());
  } else {
    console.log('electron is not an object or does not have app property');
  }
} catch (error) {
  console.error('Error loading electron:', error);
}