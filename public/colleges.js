/*
 * Official college list used by the registration chat.
 *
 * The student picks their college from one dropdown — there is no
 * "Degree College or Junior College?" question. The list is the two official
 * lists supplied by the organisers, kept in their printed order:
 *
 *  1. the Degree College List, Srno 1-34, with the location given for each;
 *  2. the JR College List, Srno 1-21, with its location.
 *
 * Five colleges appear on both lists (Sheth N.KT.T, K.V.Pendharkar,
 * G.R. Patil, A. E. Kalsekar Jr College and Jnan Vikas Mandal's Mehta Degree
 * College). Each is offered once, and the Degree College List decides its type,
 * so the dropdown has 50 colleges in all — exactly the two lists, nothing added
 * and nothing dropped.
 *
 * `level` is not asked about — it only tells the chat which College type to
 * record automatically, and it sorts the list. A college the student types in
 * themselves is recorded as "Other College"; the name is stored exactly as
 * typed, and the backend accepts any college name.
 */
(function (window) {
  'use strict';

  var COLLEGES = [
    /* Degree College List — Srno 1-34, verbatim, location as printed. */
    { name: 'Anand Vishwa Gurukul Senior Night College', level: 'degree', location: 'Thane' },
    { name: 'Satish Pradhan Dnyanasadhana College', level: 'degree', location: 'Thane' },
    { name: 'Sheth N.KT.T College Of Commerce And Sheth J.T.T College Of Science And Arts', level: 'degree', location: 'Thane' },
    { name: 'Vidya Prasarak Mandal’s B. N. Bandodkar College of Science', level: 'degree', location: 'Thane' },
    { name: 'Sahyog College of Management Studies', level: 'degree', location: 'Thane' },
    { name: 'Gyanodaya B.Sc.IT College', level: 'degree', location: 'Thane' },
    { name: 'A. P. Shah Institute of Technology', level: 'degree', location: 'Thane' },
    { name: 'Muchhala Polytechnic College', level: 'degree', location: 'Thane' },
    { name: 'Dnyan Ganga Education Trust\'s College', level: 'degree', location: 'Thane' },
    { name: 'VPM\'s Polytechnic, Thane', level: 'degree', location: 'Thane' },
    { name: 'Ramniranjan Jhunjhunwala College of Arts. Science & Commerce', level: 'degree', location: 'Ghatkopar' },
    { name: 'Universal MSG-SGKM College of Arts, Science & Commerce', level: 'degree', location: 'Ghatkopar' },
    { name: 'Keraleeya Samajam\'s Model College', level: 'degree', location: 'Dombivli' },
    { name: 'Guardian Degree College of Arts, Commerce & Science', level: 'degree', location: 'Dombivli' },
    { name: 'Vande Mataram College of Arts, Commerce and Science', level: 'degree', location: 'Dombivli' },
    { name: 'EB Madhavi College', level: 'degree', location: 'Dombivli' },
    { name: 'K.V.Pendharkar College of Arts, Science and Commerce', level: 'degree', location: 'Dombivli' },
    { name: 'G.R. Patil College Of Arts, Science & Commerce,bms & Junior College', level: 'degree', location: 'Dombivli' },
    { name: 'K. M. Agrawal College', level: 'degree', location: 'Dombivli' },
    { name: 'Kirti M. Doongursee College of Arts, Science and Commerce', level: 'degree', location: 'Dadar' },
    { name: 'Mahatma Phule College', level: 'degree', location: 'Parel' },
    { name: 'Mulund College of Commerce', level: 'degree', location: 'Mulund' },
    { name: 'V.P.M\'s R. Z. Shah College Mulund', level: 'degree', location: 'Mulund' },
    { name: 'V K Krishna Menon College', level: 'degree', location: 'Bhandup' },
    { name: 'DAV College', level: 'degree', location: 'Bhandup' },
    { name: 'Jai Bharat College Of Commerce', level: 'degree', location: 'Bhandup' },
    { name: 'Shri Ram college of commerce and science', level: 'degree', location: 'Bhandup' },
    { name: 'Guru Nanak College', level: 'degree', location: 'Bhandup' },
    { name: 'Chandrabhan Sharma College of Arts, Science and Commerce', level: 'degree', location: 'Powai' },
    { name: 'A. E. Kalsekar Jr College', level: 'degree', location: 'Mumbra' },
    { name: 'Smt. Janakibai Rama Salvi College', level: 'degree', location: 'Kalwa' },
    { name: 'Jnan Vikas Mandal\'s Mehta Degree College', level: 'degree', location: 'Airoli' },
    { name: 'Datta Meghe College Of Engineering', level: 'degree', location: 'Airoli' },
    { name: 'S.K. College of Science and Commerce', level: 'degree', location: 'Nerul' },

    /* JR College List — Srno 1-21, verbatim. The five colleges that also appear
     * on the Degree College List are already above, so they are not repeated. */
    { name: 'New Girls School & Jr. College', level: 'junior', location: 'Thane' },
    { name: 'St. John The Baptist High School and Jr. College', level: 'junior', location: 'Thane' },
    { name: 'Navodaya English High School & Junior College', level: 'junior', location: 'Thane' },
    { name: 'Smt. Savitridevi Thirani Highschool', level: 'junior', location: 'Thane' },
    { name: 'Gyanodaya Vidya Mandir and Jr.College', level: 'junior', location: 'Thane' },
    { name: 'R J Thakur Jr College', level: 'junior', location: 'Thane' },
    { name: 'St Lawrence High School', level: 'junior', location: 'Thane' },
    { name: 'G.E.I.S,M.H. High school and junior college', level: 'junior', location: 'Thane' },
    { name: 'St. Xaviers\' English High School & Jr. College', level: 'junior', location: 'Thane' },
    { name: 'Shivai Vidyalaya English Medium School and Jr college of science and commerce', level: 'junior', location: 'Thane' },
    { name: 'Royal College of Science & Commerce', level: 'junior', location: 'Dombivli' },
    { name: 'Pragati College of Artsand Commerce', level: 'junior', location: 'Dombivli' },
    { name: 'Keraleeya Samajam\'s Model Jr College', level: 'junior', location: 'Dombivli' },
    { name: 'Manisha Vidyalaya Jr. College Of Commerce, Science And Arts', level: 'junior', location: 'Kalwa' },
    { name: 'New Kalwa High School & Junior College Kalwa', level: 'junior', location: 'Kalwa' },
    { name: 'Arya Gurukul International College', level: 'junior', location: 'Airoli' },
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
