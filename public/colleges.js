/*
 * Official college list used by the registration chat.
 *
 * The student picks their college from one dropdown — there is no
 * "Degree College or Junior College?" question. The list is the merged official
 * list:
 *
 *  - the Degree College List (34 colleges, copied verbatim with the location
 *    given for each);
 *  - the junior schools from the earlier list, which the Degree College List
 *    does not cover;
 *  - the degree colleges from the earlier list that the Degree College List
 *    does not repeat, so no student loses a college they could already pick.
 *
 * `level` is not asked about — it only tells the chat which College type to
 * record automatically, and it sorts the list. A college the student types in
 * themselves is recorded as "Other College"; the name is stored exactly as
 * typed, and the backend accepts any college name.
 */
(function (window) {
  'use strict';

  var COLLEGES = [
    { name: 'A. E. Kalsekar Jr College', level: 'degree', location: 'Mumbra' },
    { name: 'A. P. Shah Institute of Technology', level: 'degree', location: 'Thane' },
    { name: 'Arya Gurukul International College', level: 'degree', location: '' },
    { name: 'Anand Vishwa Gurukul Senior Night College', level: 'degree', location: 'Thane' },
    { name: 'Chandrabhan Sharma College of Arts, Science and Commerce', level: 'degree', location: 'Powai' },
    { name: 'DAV College', level: 'degree', location: 'Bhandup' },
    { name: 'Datta Meghe College Of Engineering', level: 'degree', location: 'Airoli' },
    { name: 'Dnyan Ganga Education Trust\'s College', level: 'degree', location: 'Thane' },
    { name: 'EB Madhavi College', level: 'degree', location: 'Dombivli' },
    { name: 'G.R. Patil College Of Arts, Science & Commerce,bms & Junior College', level: 'degree', location: 'Dombivli' },
    { name: 'Guardian Degree College of Arts, Commerce & Science', level: 'degree', location: 'Dombivli' },
    { name: 'Guru Nanak College', level: 'degree', location: 'Bhandup' },
    { name: 'Gyanodaya B.Sc.IT College', level: 'degree', location: 'Thane' },
    { name: 'Jai Bharat College Of Commerce', level: 'degree', location: 'Bhandup' },
    { name: 'Jnan Vikas Mandal\'s Mehta Degree College', level: 'degree', location: 'Airoli' },
    { name: 'K. M. Agrawal College', level: 'degree', location: 'Dombivli' },
    { name: 'K.V.Pendharkar College of Arts, Science and Commerce', level: 'degree', location: 'Dombivli' },
    { name: 'Keraleeya Samajam\'s Model College', level: 'degree', location: 'Dombivli' },
    { name: 'Kirti M. Doongursee College of Arts, Science and Commerce', level: 'degree', location: 'Dadar' },
    { name: 'Mahatma Phule College', level: 'degree', location: 'Parel' },
    { name: 'Muchhala Polytechnic College', level: 'degree', location: 'Thane' },
    { name: 'Mulund College of Commerce', level: 'degree', location: 'Mulund' },
    { name: 'Pragati College of Artsand Commerce', level: 'degree', location: '' },
    { name: 'Ramniranjan Jhunjhunwala College of Arts. Science & Commerce', level: 'degree', location: 'Ghatkopar' },
    { name: 'Royal College of Science & Commerce', level: 'degree', location: '' },
    { name: 'S.K. College of Science and Commerce', level: 'degree', location: 'Nerul' },
    { name: 'Sahyog College of Management Studies', level: 'degree', location: 'Thane' },
    { name: 'Satish Pradhan Dnyanasadhana College', level: 'degree', location: 'Thane' },
    { name: 'Sheth N.KT.T College Of Commerce And Sheth J.T.T College Of Science And Arts', level: 'degree', location: 'Thane' },
    { name: 'Shri Ram college of commerce and science', level: 'degree', location: 'Bhandup' },
    { name: 'Smt. Janakibai Rama Salvi College', level: 'degree', location: 'Kalwa' },
    { name: 'Universal MSG-SGKM College of Arts, Science & Commerce', level: 'degree', location: 'Ghatkopar' },
    { name: 'V K Krishna Menon College', level: 'degree', location: 'Bhandup' },
    { name: 'V.P.M\'s R. Z. Shah College Mulund', level: 'degree', location: 'Mulund' },
    { name: 'Vande Mataram College of Arts, Commerce and Science', level: 'degree', location: 'Dombivli' },
    { name: 'Vidya Prasarak Mandal’s B. N. Bandodkar College of Science', level: 'degree', location: 'Thane' },
    { name: "VPM's Polytechnic, Thane", level: 'degree', location: 'Thane' },
    { name: 'G.E.I.S,M.H. High school and junior college', level: 'junior', location: '' },
    { name: 'Gyanodaya Vidya Mandir and Jr.College', level: 'junior', location: '' },
    { name: 'Keraleeya Samajam\'s Model Jr College', level: 'junior', location: '' },
    { name: 'Manisha Vidyalaya Jr. College Of Commerce, Science And Arts', level: 'junior', location: '' },
    { name: 'Navodaya English High School & Junior College', level: 'junior', location: '' },
    { name: 'New Girls School & Jr. College', level: 'junior', location: '' },
    { name: 'New Kalwa High School & Junior College Kalwa', level: 'junior', location: 'Kalwa' },
    { name: 'R J Thakur Jr College', level: 'junior', location: '' },
    { name: 'Shivai Vidyalaya English Medium School and Jr college of science and commerce', level: 'junior', location: '' },
    { name: 'Smt. Savitridevi Thirani Highschool', level: 'junior', location: '' },
    { name: "St. John The Baptist High School and Jr. College", level: 'junior', location: '' },
    { name: 'St Lawrence High School', level: 'junior', location: '' },
    { name: "St. Xaviers' English High School & Jr. College", level: 'junior', location: '' },
  ];

  var OTHER_LABEL = 'Other College — Please enter your college name';
  var OTHER_TYPE = 'Other College';

  /** The label shown in the dropdown: name, plus the location when it is known. */
  function label(college) {
    return college.location ? college.name + ' — ' + college.location : college.name;
  }

  /** The College type recorded for a college, from the list it came from. */
  function typeFor(college) {
    if (!college) return OTHER_TYPE;
    return college.level === 'junior' ? 'Junior College' : 'Degree College';
  }

  /**
   * The official entry for a name, else null. The comparison is exact apart
   * from letter case, so a college name is never silently changed: anything the
   * student typed that is not on the list is recorded exactly as they typed it
   * and counted as "Other College".
   */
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
    otherType: OTHER_TYPE,
    label: label,
    match: match,
    typeFor: typeFor,
  };
})(window);
