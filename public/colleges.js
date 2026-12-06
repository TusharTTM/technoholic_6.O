/*
 * Official college list used by the registration chat.
 *
 * The names are copied verbatim from the list supplied to the bot. Do not
 * rename or "tidy" them. `level` is only a grouping hint so the chat can show
 * the Degree and Junior lists in a sensible order — every college stays
 * selectable under both categories, so no student is ever blocked by a wrong
 * guess. `location` is left blank until the organisers confirm it.
 *
 * Students whose college is not listed choose "Other College" and type the
 * name; the backend accepts any college name.
 */
(function (window) {
  'use strict';

  var COLLEGES = [
    { name: 'New Girls School & Jr. College', level: 'junior', location: '' },
    { name: 'St. John The Baptist High School and Jr. College', level: 'junior', location: '' },
    { name: 'Navodaya English High School & Junior College', level: 'junior', location: '' },
    { name: 'Smt. Savitridevi Thirani Highschool', level: 'junior', location: '' },
    { name: 'Sheth N.KT.T College Of Commerce And Sheth J.T.T College Of Science And Arts', level: 'degree', location: '' },
    { name: 'Gyanodaya Vidya Mandir and Jr.College', level: 'junior', location: '' },
    { name: 'R J Thakur Jr College', level: 'junior', location: '' },
    { name: 'St Lawrence High School', level: 'junior', location: '' },
    { name: 'G.E.I.S,M.H. High school and junior college', level: 'junior', location: '' },
    { name: "St. Xaviers' English High School & Jr. College", level: 'junior', location: '' },
    { name: 'Shivai Vidyalaya English Medium School and Jr college of science and commerce', level: 'junior', location: '' },
    { name: 'Royal College of Science & Commerce', level: 'degree', location: '' },
    { name: 'Pragati College of Artsand Commerce', level: 'degree', location: '' },
    { name: 'K.V.Pendharkar College of Arts, Science and Commerce', level: 'degree', location: '' },
    { name: "Keraleeya Samajam's Model Jr College", level: 'junior', location: '' },
    { name: 'G.R. Patil College Of Arts, Science & Commerce,bms & Junior College', level: 'both', location: '' },
    { name: 'A. E. Kalsekar Jr College', level: 'junior', location: '' },
    { name: 'Manisha Vidyalaya Jr. College Of Commerce, Science And Arts', level: 'junior', location: '' },
    { name: 'New Kalwa High School & Junior College Kalwa', level: 'junior', location: 'Kalwa' },
    { name: "Jnan Vikas Mandal's Mehta Degree College", level: 'degree', location: '' },
    { name: 'Arya Gurukul International College', level: 'both', location: '' },
  ];

  var OTHER_LABEL = 'Other College — Please enter your college name';

  /** Colleges to show for a category, best matches first, then the rest. */
  function forLevel(level) {
    var preferred = COLLEGES.filter(function (college) {
      return college.level === level || college.level === 'both';
    });
    var rest = COLLEGES.filter(function (college) {
      return preferred.indexOf(college) === -1;
    });
    return preferred.concat(rest);
  }

  /** Exact, case-insensitive match against the official list, else null. */
  function match(name) {
    var wanted = String(name == null ? '' : name).trim().toLowerCase();
    if (!wanted) return null;
    return COLLEGES.filter(function (college) {
      return college.name.toLowerCase() === wanted;
    })[0] || null;
  }

  window.TECHNOHOLIC_COLLEGES = {
    list: COLLEGES,
    otherLabel: OTHER_LABEL,
    forLevel: forLevel,
    match: match,
  };
})(window);
