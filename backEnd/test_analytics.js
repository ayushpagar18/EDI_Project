import axios from 'axios';

async function check() {
  try {
    const response = await axios.get('http://localhost:5000/api/v1/issues/analytics', {
      headers: {
        // Need to pass cookie or mock the controller
      }
    });
    console.log(response.data);
  } catch (e) {
    console.error(e.message);
  }
}
check();
