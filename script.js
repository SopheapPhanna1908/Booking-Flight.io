// Dummy login user
const dummyUser = { email: "Phanna@gmail.com", password: "123" };

// LocalStorage init
if (!localStorage.bookings) localStorage.setItem('bookings', JSON.stringify([]));

// Login
const loginForm = document.getElementById('loginForm');
if(loginForm){
  loginForm.addEventListener('submit', e=>{
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    if(email===dummyUser.email && password===dummyUser.password){
      alert("✅ Login successful!");
      window.location.href = "menu.html";
    } else alert("❌ Invalid email or password!");
  });
}

// Logout
function logout() { window.location.href = "index.html"; }

// Seat Map
const seatsContainer = document.getElementById('seats');
let selectedSeat = null;
if(seatsContainer){
  const rows = 5, cols = 6;
  const bookedSeats = JSON.parse(localStorage.getItem('bookings')).map(b=>b.seat);
  for(let r=1;r<=rows;r++){
    for(let c=1;c<=cols;c++){
      const seat = document.createElement('div');
      seat.className = 'seat';
      seat.innerText = r + String.fromCharCode(64+c);
      // Show if seat has been booked before but still allow selection
      if(bookedSeats.includes(seat.innerText)) seat.classList.add('booked');
      seat.addEventListener('click', ()=>{
        // Allow all seats to be selected, including previously booked ones
        document.querySelectorAll('.seat').forEach(s=>s.classList.remove('selected'));
        seat.classList.add('selected');
        selectedSeat = seat.innerText;
        calculatePrice();
      });
      seatsContainer.appendChild(seat);
    }
  }
}

// Price Calculation
const ticketClass = document.getElementById('ticketClass');
const luggage = document.getElementById('luggage');
const meal = document.getElementById('meal');
const insurance = document.getElementById('insurance');
const totalPrice = document.getElementById('totalPrice');

function calculatePrice(){
  let price = 0;
  if(ticketClass?.value==='economy') price+=100;
  else if(ticketClass?.value==='business') price+=200;
  else if(ticketClass?.value==='first') price+=400;
  if(luggage?.value) price+=parseInt(luggage.value)*10;
  if(meal?.value==='veg') price+=10;
  else if(meal?.value==='nonveg') price+=15;
  else if(meal?.value==='vegan') price+=12;
  if(insurance?.checked) price+=20;
  totalPrice.innerText = price;
}
[ticketClass,luggage,meal,insurance].forEach(el=>el?.addEventListener('change', calculatePrice));
luggage?.addEventListener('input', calculatePrice);

// Display Booking History in Form
function displayBookingHistory(){
  const historyDiv = document.getElementById('bookingHistory');
  if(!historyDiv) return;
  
  const bookings = JSON.parse(localStorage.getItem('bookings'));
  if(bookings.length === 0){
    historyDiv.innerHTML = '<p class="text-muted">No previous bookings</p>';
    return;
  }
  
  let historyHTML = '';
  bookings.slice(-5).forEach((b, i) => {
    historyHTML += `
      <div class="border-bottom mb-2 pb-2">
        <small><strong>${b.flightNumber || 'N/A'}</strong> - ${b.fromCountry || 'N/A'} ➜ ${b.toCountry || 'N/A'}</small><br>
        <small>${b.name} | ${b.departureDate || 'N/A'} | Seat: ${b.seat} | $${b.price}</small>
      </div>
    `;
  });
  historyDiv.innerHTML = historyHTML;
}

// Clear Booking History
async function clearBookingHistory(){
  if(confirm("❌ Are you sure you want to clear all booking history?")){
    try {
      await BookingStorage.clearAllBookings();
      alert("✅ Booking history cleared.");
      
      // Reload bookings from API (should be empty now)
      if(bookingList) {
        await loadBookingsFromAPI();
      } else {
        // If not on history page, just reload the page
        location.reload();
      }
    } catch (error) {
      console.error('Error clearing booking history:', error);
      alert("❌ Failed to clear booking history. Please try again.");
    }
  }
}

// Initialize booking history display only on history page
if(document.getElementById('bookingList')){
  // This will run on history.html page
}

// Booking Submission
const bookingForm = document.getElementById('bookingForm');
if(bookingForm){
  bookingForm.addEventListener('submit', async e=>{
    e.preventDefault();
    if(!selectedSeat) return alert("⚠️ Please select a seat!");
    
    // Get all form values including new flight details
    const fromCountry = document.getElementById('fromCountry').value;
    const toCountry = document.getElementById('toCountry').value;
    const flightNumber = document.getElementById('flightNumber').value;
    const departureDate = document.getElementById('departureDate').value;
    const arrivalDate = document.getElementById('arrivalDate').value;
    const name = document.querySelector('input[placeholder="John Doe"]').value;
    const phone = document.querySelector('input[placeholder="(123) 456-7890"]').value;
    const email = document.querySelector('input[placeholder="john.doe@email.com"]').value;
    const passport = document.querySelector('input[placeholder="Passport Number"]').value;
    
    const bookingData = {
      fromCountry,
      toCountry,
      flightNumber,
      departureDate,
      arrivalDate,
      name,
      phone,
      email,
      passport,
      seat: selectedSeat,
      ticketClass: ticketClass.value,
      luggage: parseInt(luggage.value) || 0,
      meal: meal.value,
      insurance: insurance.checked,
      price: parseInt(totalPrice.innerText) || 0,
      bookingDate: new Date().toISOString().split('T')[0]
    };

    try {
      // Show loading state
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const originalText = submitBtn.innerHTML;
      submitBtn.innerHTML = '<i class="spinner-border spinner-border-sm me-2"></i>Saving...';
      submitBtn.disabled = true;

      // Save to MongoDB via API
      await BookingStorage.saveBooking(bookingData);
      
      alert("✅ Booking saved! Proceed to payment.");
      window.location.href = "payment.html";
    } catch (error) {
      console.error('Error saving booking:', error);
      alert("❌ Failed to save booking. Please try again.");
      
      // Reset button state
      const submitBtn = e.target.querySelector('button[type="submit"]');
      submitBtn.innerHTML = originalText;
      submitBtn.disabled = false;
    }
  });
}

// Payment
const paymentForm = document.getElementById('paymentForm');
if(paymentForm){
  paymentForm.addEventListener('submit', e=>{
    e.preventDefault();
    alert("✅ Payment successful! Booking confirmed.");
    window.location.href = "menu.html";
  });
}

// Global variables for search functionality
let allBookings = [];
let filteredBookings = [];

// Booking History
const bookingList = document.getElementById('bookingList');
if(bookingList){
  // Load bookings from MongoDB
  loadBookingsFromAPI();
}

// Load bookings from API
async function loadBookingsFromAPI() {
  try {
    // Show loading state
    if(bookingList) {
      bookingList.innerHTML = `
        <div class="text-center py-5">
          <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">Loading...</span>
          </div>
          <p class="text-muted mt-3">Loading your bookings...</p>
        </div>
      `;
    }

    allBookings = await BookingStorage.getBookings();
    filteredBookings = [...allBookings]; // Copy all bookings initially
    displayBookings(filteredBookings);
  } catch (error) {
    console.error('Error loading bookings:', error);
    if(bookingList) {
      bookingList.innerHTML = `
        <div class="text-center py-5">
          <i class="bi bi-exclamation-triangle text-warning" style="font-size: 4rem;"></i>
          <h4 class="text-muted mt-3">Failed to load bookings</h4>
          <p class="text-muted">Please check your connection and try again</p>
          <button class="btn btn-outline-primary" onclick="loadBookingsFromAPI()">Retry</button>
        </div>
      `;
    }
  }
}

// Function to display bookings
function displayBookings(bookingsToShow) {
  if(!bookingList) return;
  
  bookingList.innerHTML='';
  
  if(bookingsToShow.length === 0) {
    bookingList.innerHTML = `
      <div class="text-center py-5">
        <i class="bi bi-calendar-x text-muted" style="font-size: 4rem;"></i>
        <h4 class="text-muted mt-3">No bookings found</h4>
        <p class="text-muted">Your flight bookings will appear here</p>
      </div>
    `;
  } else {
    bookingsToShow.forEach((b,i)=>{
      // Use MongoDB _id for edit/delete functions
      const bookingId = b._id || b.id;
      const div = document.createElement('div');
      div.className="card";
      div.innerHTML = `
        <div class="card-body p-3">
          <!-- Flight Header -->
          <div class="d-flex justify-content-between align-items-start mb-2">
            <div class="flight-route">
              <i class="bi bi-airplane-fill text-primary me-2"></i>
              Flight ${b.flightNumber || 'N/A'}
            </div>
            <div class="price-badge">
              $${b.price}
            </div>
          </div>

          <!-- Route Information -->
          <div class="d-flex align-items-center mb-2">
            <div class="text-center flex-grow-1">
              <div class="fw-bold text-dark">${b.fromCountry || 'N/A'}</div>
              <small class="text-muted">Origin</small>
            </div>
            <div class="px-3">
              <i class="bi bi-arrow-right text-muted"></i>
            </div>
            <div class="text-center flex-grow-1">
              <div class="fw-bold text-dark">${b.toCountry || 'N/A'}</div>
              <small class="text-muted">Destination</small>
            </div>
          </div>

          <!-- Flight Details -->
          <div class="row flight-details mb-2">
            <div class="col-md-4">
              <small class="text-muted d-block">Departure</small>
              <div>${b.departureDate || 'N/A'}</div>
            </div>
            <div class="col-md-4">
              <small class="text-muted d-block">Arrival</small>
              <div>${b.arrivalDate || 'N/A'}</div>
            </div>
            <div class="col-md-4">
              <small class="text-muted d-block">Seat</small>
              <div>${b.seat} (${b.ticketClass?.toUpperCase() || 'N/A'})</div>
            </div>
          </div>

          <!-- Passenger Information -->
          <div class="passenger-info">
            <div class="row">
              <div class="col-md-6">
                <div class="d-flex align-items-center mb-2">
                  <i class="bi bi-person-fill text-muted me-2"></i>
                  <strong>${b.name}</strong>
                </div>
                <div class="d-flex align-items-center">
                  <i class="bi bi-telephone-fill text-muted me-2"></i>
                  <span>${b.phone}</span>
                </div>
              </div>
              <div class="col-md-6">
                <div class="d-flex align-items-center mb-2">
                  <i class="bi bi-envelope-fill text-muted me-2"></i>
                  <span>${b.email}</span>
                </div>
                <div class="d-flex align-items-center">
                  <i class="bi bi-pass-fill text-muted me-2"></i>
                  <span>${b.passport}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Extras -->
          <div class="flight-details mb-2">
            <div class="row">
              <div class="col-md-4">
                <small class="text-muted d-block">Luggage</small>
                <div>${b.luggage || 0} kg</div>
              </div>
              <div class="col-md-4">
                <small class="text-muted d-block">Meal</small>
                <div>${b.meal || 'None'}</div>
              </div>
              <div class="col-md-4">
                <small class="text-muted d-block">Insurance</small>
                <div>${b.insurance ? 'Yes' : 'No'}</div>
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div class="d-flex justify-content-between align-items-center">
            <small class="text-muted">Booked: ${b.bookingDate || 'N/A'}</small>
            <div class="booking-actions d-flex">
              <button class="btn btn-sm btn-outline-primary" onclick="editBooking('${bookingId}')">
                <i class="bi bi-pencil me-1"></i>Edit
              </button>
              <button class="btn btn-sm btn-outline-danger" onclick="deleteBooking('${bookingId}')">
                <i class="bi bi-trash me-1"></i>Delete
              </button>
            </div>
          </div>
        </div>
      `;
      bookingList.appendChild(div);
    });
  }
  
  // Update search results counter
  updateSearchResults(bookingsToShow.length);
}

// Search functionality
async function searchBookings() {
  const searchTerm = document.getElementById('searchInput')?.value || '';
  
  try {
    if(searchTerm.trim() === '') {
      filteredBookings = [...allBookings];
    } else {
      // Use API search for better performance with large datasets
      try {
        filteredBookings = await BookingAPI.searchBookings(searchTerm);
      } catch (error) {
        console.log('API search failed, using local filter');
        // Fallback to local search
        filteredBookings = allBookings.filter(booking => {
          const searchFields = [
            booking.flightNumber || '',
            booking.name || '',
            booking.fromCountry || '',
            booking.toCountry || '',
            booking.departureDate || '',
            booking.arrivalDate || '',
            booking.phone || '',
            booking.email || '',
            booking.ticketClass || '',
            booking.seat || ''
          ];
          
          return searchFields.some(field => 
            field.toLowerCase().includes(searchTerm.toLowerCase())
          );
        });
      }
    }
    
    displayBookings(filteredBookings);
  } catch (error) {
    console.error('Search error:', error);
    alert('Search failed. Please try again.');
  }
}

// Clear search
function clearSearch() {
  document.getElementById('searchInput').value = '';
  filteredBookings = [...allBookings];
  displayBookings(filteredBookings);
}

// Update search results counter
function updateSearchResults(count) {
  const searchResults = document.getElementById('searchResults');
  if(searchResults) {
    const searchTerm = document.getElementById('searchInput')?.value || '';
    if(searchTerm.trim() === '') {
      searchResults.textContent = `Showing ${count} booking${count !== 1 ? 's' : ''}`;
    } else {
      searchResults.textContent = `Found ${count} booking${count !== 1 ? 's' : ''} matching "${searchTerm}"`;
    }
  }
}

// Delete Booking
async function deleteBooking(bookingId){
  if(confirm("❌ Are you sure you want to delete this booking?")){
    try {
      // For MongoDB, we need the booking ID, not array index
      const booking = allBookings.find(b => b._id === bookingId);
      if(!booking) {
        alert("❌ Booking not found!");
        return;
      }

      await BookingStorage.deleteBooking(bookingId);
      alert("✅ Booking deleted.");
      
      // Reload bookings from API
      await loadBookingsFromAPI();
    } catch (error) {
      console.error('Error deleting booking:', error);
      alert("❌ Failed to delete booking. Please try again.");
    }
  }
}

// Edit Booking (full modal edit)
function editBooking(bookingId){
  const b = allBookings.find(booking => booking._id === bookingId);
  if(!b) {
    alert("❌ Booking not found!");
    return;
  }

  const editFormHtml = `
    <div id="editModal" style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;z-index:1000;">
      <form id="editForm" class="p-4 bg-white rounded shadow" style="width:350px;">
        <h4>Edit Booking</h4>
        <input type="text" class="form-control mb-2" id="editName" placeholder="Full Name" value="${b.name}" required>
        <input type="tel" class="form-control mb-2" id="editPhone" placeholder="Phone" value="${b.phone}" required>
        <input type="email" class="form-control mb-2" id="editEmail" placeholder="Email" value="${b.email}" required>
        <input type="text" class="form-control mb-2" id="editPassport" placeholder="Passport" value="${b.passport}" required>
        <select id="editTicketClass" class="form-select mb-2" required>
          <option value="economy">Economy ($100)</option>
          <option value="business">Business ($200)</option>
          <option value="first">First ($400)</option>
        </select>
        <input type="number" class="form-control mb-2" id="editLuggage" placeholder="Luggage (kg)" value="${b.luggage}">
        <select id="editMeal" class="form-select mb-2">
          <option value="">Meal Preference</option>
          <option value="veg">Vegetarian ($10)</option>
          <option value="nonveg">Non-Vegetarian ($15)</option>
          <option value="vegan">Vegan ($12)</option>
        </select>
        <div class="form-check mb-3">
          <input type="checkbox" class="form-check-input" id="editInsurance" ${b.insurance?'checked':''}>
          <label for="editInsurance" class="form-check-label">Add Insurance ($20)</label        </div>
        <h5>Total Price: $<span id="editTotalPrice">0</span></h5>
        <button type="submit" class="btn btn-success w-100 mb-2">Save</button>
        <button type="button" id="cancelEdit" class="btn btn-secondary w-100">Cancel</button>
      </form>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', editFormHtml);

  const editForm = document.getElementById('editForm');
  const editTicketClass = document.getElementById('editTicketClass');
  const editLuggage = document.getElementById('editLuggage');
  const editMeal = document.getElementById('editMeal');
  const editInsurance = document.getElementById('editInsurance');
  const editTotalPrice = document.getElementById('editTotalPrice');

  // Set current values
  editTicketClass.value = b.ticketClass;
  editMeal.value = b.meal;

  // Calculate price function
  function calculateEditPrice() {
    let price = 0;
    if(editTicketClass.value==='economy') price+=100;
    else if(editTicketClass.value==='business') price+=200;
    else if(editTicketClass.value==='first') price+=400;
    if(editLuggage.value) price+=parseInt(editLuggage.value)*10;
    if(editMeal.value==='veg') price+=10;
    else if(editMeal.value==='nonveg') price+=15;
    else if(editMeal.value==='vegan') price+=12;
    if(editInsurance.checked) price+=20;
    editTotalPrice.innerText = price;
  }
  [editTicketClass, editLuggage, editMeal, editInsurance].forEach(el => el.addEventListener('change', calculateEditPrice));
  editLuggage.addEventListener('input', calculateEditPrice);
  calculateEditPrice();

  // Cancel button closes modal
  document.getElementById('cancelEdit').addEventListener('click', ()=>{
    document.getElementById('editModal').remove();
  });

  // Save edited booking
  editForm.addEventListener('submit', async e=>{
    e.preventDefault();
    
    const updatedBooking = {
      ...b, // Keep existing data
      name: document.getElementById('editName').value,
      phone: document.getElementById('editPhone').value,
      email: document.getElementById('editEmail').value,
      passport: document.getElementById('editPassport').value,
      ticketClass: editTicketClass.value,
      luggage: parseInt(editLuggage.value) || 0,
      meal: editMeal.value,
      insurance: editInsurance.checked,
      price: parseInt(editTotalPrice.innerText) || 0
    };

    try {
      // Show loading state
      const submitBtn = editForm.querySelector('button[type="submit"]');
      const originalText = submitBtn.innerHTML;
      submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Saving...';
      submitBtn.disabled = true;

      await BookingAPI.updateBooking(bookingId, updatedBooking);
      alert("✅ Booking updated successfully!");
      document.getElementById('editModal').remove();
      
      // Reload bookings from API
      await loadBookingsFromAPI();
    } catch (error) {
      console.error('Error updating booking:', error);
      alert("❌ Failed to update booking. Please try again.");
      
      // Reset button state
      const submitBtn = editForm.querySelector('button[type="submit"]');
      submitBtn.innerHTML = originalText;
      submitBtn.disabled = false;
    }
  });
}

