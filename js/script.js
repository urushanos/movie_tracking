/*
function showForm(formId){
    document.querySelectorAll(".form-elem").forEach(form => form.classList.remove("active"));
    document.getElementById(formId).classList.add("active");
}
*/

function showForm(formId) {
  document.getElementById('login-form').classList.remove('active');
  document.getElementById('register-form').classList.remove('active');
  document.getElementById(formId).classList.add('active');
}