document.addEventListener('DOMContentLoaded', () => {
  const burgerMenu = document.getElementById('burgerMenu');
  const sideMenu = document.getElementById('sideMenu');
  const mainContent = document.getElementById('mainContent');
  const testResults = document.getElementById('test-results');
  
  // Toggle side menu
  burgerMenu.addEventListener('click', () => {
    sideMenu.classList.toggle('active');
    mainContent.classList.toggle('menu-open');
    
    // Animate burger icon
    burgerMenu.classList.toggle('active');
  });
  
  // Close menu when clicking outside
  document.addEventListener('click', (event) => {
    const isClickInsideMenu = sideMenu.contains(event.target);
    const isClickOnBurger = burgerMenu.contains(event.target);
    
    if (!isClickInsideMenu && !isClickOnBurger && sideMenu.classList.contains('active')) {
      sideMenu.classList.remove('active');
      mainContent.classList.remove('menu-open');
      burgerMenu.classList.remove('active');
    }
  });
  
  // Test buttons functionality
  document.getElementById('testBtn1').addEventListener('click', () => {
    testResults.innerHTML = '<p>Testing Mechanic 1: Success! Parameter interaction working.</p>';
    console.log('Test 1 executed');
  });
  
  document.getElementById('testBtn2').addEventListener('click', () => {
    testResults.innerHTML = '<p>Testing Mechanic 2: Success! Game simulation logic working.</p>';
    console.log('Test 2 executed');
  });
  
  document.getElementById('testBtn3').addEventListener('click', () => {
    testResults.innerHTML = '<p>Testing Mechanic 3: Success! Multi-player mechanics working.</p>';
    console.log('Test 3 executed');
  });
  
  // Parameter slider functionality
  const param1 = document.getElementById('param1');
  const param1Value = document.getElementById('param1-value');
  param1.addEventListener('input', () => {
    param1Value.textContent = param1.value;
  });
  
  const param2 = document.getElementById('param2');
  const param2Value = document.getElementById('param2-value');
  param2.addEventListener('input', () => {
    param2Value.textContent = param2.value;
  });
  
  // Cell interaction for game simulation
  const cells = document.querySelectorAll('.cell');
  cells.forEach((cell, index) => {
    cell.addEventListener('click', () => {
      cell.style.background = `rgba(${100 + index * 40}, ${50 + index * 20}, ${150 - index * 10}, 0.8)`;
      testResults.innerHTML = `<p>Player ${index + 1} cell activated!</p>`;
      
      // Reset after a short time
      setTimeout(() => {
        cell.style.background = '';
      }, 1000);
    });
  });
  
  // Initialize parameter displays
  param1Value.textContent = param1.value;
  param2Value.textContent = param2.value;
});