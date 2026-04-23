document.querySelector('button').addEventListener('click', function() {
  const title = document.getElementById('title').value;
  if (title) {
    alert('✅ Content saved! Score: 8.5/10');
    document.getElementById('title').value = '';
  } else {
    alert('Please fill in the title');
  }
});