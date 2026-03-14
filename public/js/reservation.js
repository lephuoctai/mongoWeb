// Reservation logic (in-memory)
// Implements FIFO queue behavior and 48-hour hold
const reservation = (function(){
  let reservations = []; // {id, bookId, userId, status, reservedAt}

  function now(){ return Date.now(); }

  function load(initial){
    reservations = (initial||[]).map(r=>Object.assign({},r));
    cleanupExpired();
  }

  function cleanupExpired(){
    const cutoff = now() - 48*60*60*1000; // 48 hours
    const before = reservations.length;
    reservations = reservations.filter(r=>{
      if(r.status!=='held') return true;
      return r.reservedAt >= cutoff;
    });
    return before-reservations.length;
  }

  function list(){ cleanupExpired(); return reservations.slice(); }

  function canReserve(user,bookId){
    if(!user) throw new Error('Login required');
    if(user.status!=='active') throw new Error('Account not active');
    // check user's total borrow+reservations - in mock only reservations
    const userCount = reservations.filter(r=>r.userId===user.id && (r.status==='held' || r.status==='borrowed')).length;
    if(userCount>=3) throw new Error('Limit 3 items (borrowed + reserved)');
    // TODO check overdue - not implemented in mock
    return true;
  }

  function reserve(user, bookId){
    canReserve(user, bookId);
    const id = Math.max(0,...reservations.map(r=>r.id||0))+1;
    const r = {id, bookId, userId:user.id, status:'held', reservedAt: now()};
    reservations.push(r);
    return r;
  }

  // When book becomes available, librarian confirms and marks borrowed
  function confirmBorrow(reservationId){
    const r = reservations.find(x=>x.id===reservationId);
    if(!r) throw new Error('Reservation not found');
    r.status='borrowed';
    r.borrowedAt = now();
    r.dueAt = now() + 7*24*60*60*1000; // 7 days
    return r;
  }

  function cancel(reservationId){
    const idx = reservations.findIndex(x=>x.id===reservationId);
    if(idx===-1) throw new Error('Reservation not found');
    const removed = reservations.splice(idx,1)[0];
    return removed;
  }

  return {load, list, reserve, cancel, confirmBorrow, cleanupExpired};
})();

