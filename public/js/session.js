// In-memory session mock (no localStorage)
// Exposes login/logout/register and currentUser accessor
const session = (function(){
  let users = [];
  let reservations = [];
  let books = [];
  let currentUser = null; // runtime only

  async function init(){
    users = await api.getUsers();
    books = await api.getBooks();
    reservations = await api.getReservations();
    // normalize passwords: in mock data passwords are plaintext for demo only
  }

  function getCurrentUser(){
    return currentUser;
  }

  function logout(){
    currentUser = null;
  }

  function register(userData){
    const exists = users.find(u=>u.email===userData.email || u.username===userData.username);
    if(exists) throw new Error('User exists');
    const id = Math.max(0,...users.map(u=>u.id))+1;
    const newUser = Object.assign({id,role:'reader',status:'active',balance:0,currency:'VND'},userData);
    users.push(newUser);
    currentUser = newUser;
    return newUser;
  }

  function login({email,password}){
    const found = users.find(u=>u.email===email && u.password===password);
    if(!found) throw new Error('Invalid credentials');
    if(found.status!=='active') throw new Error('Account not active');
    currentUser = found;
    return found;
  }

  // Expose read-only copies
  function listUsers(){ return users.slice(); }
  function listBooks(){ return books.slice(); }
  function listReservations(){ return reservations.slice(); }

  return {init, getCurrentUser, login, logout, register, listUsers, listBooks, listReservations};
})();

