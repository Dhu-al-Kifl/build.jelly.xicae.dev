import './style.css';

const query = new URLSearchParams(location.search);
if(query.has('classic') || query.has('islands')) void import('./main');
else void import('./runner');
