/* Topic registry. To add a topic: add a line here and a file in topics/<course>/<id>.html.
   group = sidebar sub-heading inside the course. */
window.COURSES = [
  {id: 'paediatrics', title: 'Paediatrics', year: 5}
];
window.TOPICS = [
  {id: 'uti',       course: 'paediatrics', group: 'Nephrology & urology',  title: 'Urinary tract infection', short: 'UTI'},
  {id: 'pals',      course: 'paediatrics', group: 'Emergencies',           title: 'PALS: shock & respiratory failure', short: 'PALS'},
  {id: 'pertussis', course: 'paediatrics', group: 'Infectious diseases',   title: 'Whooping cough (pertussis)', short: 'Whooping cough'}
];
