// Minimal API wrapper for frontend mock (reads mock-data JSON files)
// Uses window.API from js/config.js
const api = (function(){
  async function get(url){
    const res = await fetch(url,{cache: 'no-store'});
    if(!res.ok) throw new Error('Failed to fetch '+url);
    return res.json();
  }

  // For POST/PUT in this mock environment we only update in-memory copies on the client.
  // The functions below return the updated object but do not persist to disk.

  return {
    getBooks: ()=>get(window.API.BOOKS_URL),
    getEvents: ()=>get(window.API.EVENTS_URL),
    getUsers: ()=>get(window.API.USERS_URL),
    getReservations: ()=>get(window.API.RESERVATIONS_URL).catch(()=>[])
  };
})();

