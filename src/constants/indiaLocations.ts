/**
 * Comprehensive India-specific location data for participant onboarding
 * States and major cities/towns for HIPAA/PDPA compliant data collection
 */

export const INDIA_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  // Union Territories
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry'
] as const;

export type IndiaState = typeof INDIA_STATES[number];

// Comprehensive list of major cities, towns, and district headquarters by state
export const INDIA_CITIES: Record<IndiaState, string[]> = {
  'Andhra Pradesh': [
    'Visakhapatnam', 'Vijayawada', 'Guntur', 'Nellore', 'Kurnool', 'Kakinada', 
    'Rajahmundry', 'Tirupati', 'Kadapa', 'Anantapur', 'Eluru', 'Ongole', 
    'Nandyal', 'Machilipatnam', 'Adoni', 'Tenali', 'Chittoor', 'Hindupur', 
    'Proddatur', 'Bhimavaram', 'Madanapalle', 'Guntakal', 'Dharmavaram', 
    'Gudivada', 'Srikakulam', 'Narasaraopet', 'Rajampet', 'Tadpatri', 
    'Chilakaluripet', 'Vizianagaram'
  ],
  'Arunachal Pradesh': [
    'Itanagar', 'Naharlagun', 'Pasighat', 'Tawang', 'Ziro', 'Bomdila', 
    'Tezu', 'Seppa', 'Changlang', 'Anini', 'Along', 'Roing', 'Namsai', 
    'Khonsa', 'Daporijo', 'Longding', 'Yingkiong'
  ],
  'Assam': [
    'Guwahati', 'Silchar', 'Dibrugarh', 'Jorhat', 'Nagaon', 'Tinsukia', 
    'Tezpur', 'Bongaigaon', 'Diphu', 'Dhubri', 'North Lakhimpur', 'Karimganj', 
    'Sivasagar', 'Goalpara', 'Barpeta', 'Haflong', 'Mangaldoi', 'Kokrajhar', 
    'Hailakandi', 'Morigaon', 'Nalbari', 'Rangia', 'Golaghat', 'Hojai'
  ],
  'Bihar': [
    'Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Darbhanga', 'Purnia', 
    'Arrah', 'Begusarai', 'Katihar', 'Munger', 'Chhapra', 'Danapur', 
    'Bettiah', 'Saharsa', 'Sasaram', 'Hajipur', 'Dehri', 'Siwan', 
    'Motihari', 'Nawada', 'Bagaha', 'Buxar', 'Kishanganj', 'Sitamarhi', 
    'Jamalpur', 'Jehanabad', 'Aurangabad', 'Bihar Sharif', 'Samastipur', 
    'Madhubani', 'Supaul', 'Araria', 'Gopalganj', 'Madhepura', 'Bhabua'
  ],
  'Chhattisgarh': [
    'Raipur', 'Bhilai', 'Bilaspur', 'Korba', 'Durg', 'Rajnandgaon', 
    'Raigarh', 'Jagdalpur', 'Ambikapur', 'Dhamtari', 'Mahasamund', 
    'Chirmiri', 'Bhatapara', 'Dalli-Rajhara', 'Naila Janjgir', 'Tilda Newra', 
    'Mungeli', 'Manendragarh', 'Sakti', 'Saraipali', 'Kanker', 'Kawardha', 
    'Kondagaon', 'Dongargarh', 'Bemetara'
  ],
  'Goa': [
    'Panaji', 'Vasco da Gama', 'Margao', 'Mapusa', 'Ponda', 'Bicholim', 
    'Curchorem', 'Sanquelim', 'Cuncolim', 'Valpoi', 'Pernem', 'Quepem', 
    'Canacona', 'Sanguem'
  ],
  'Gujarat': [
    'Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Bhavnagar', 'Jamnagar', 
    'Junagadh', 'Gandhinagar', 'Anand', 'Nadiad', 'Morbi', 'Surendranagar', 
    'Bharuch', 'Vapi', 'Navsari', 'Veraval', 'Porbandar', 'Godhra', 
    'Bhuj', 'Ankleshwar', 'Botad', 'Gandhidham', 'Palanpur', 'Valsad', 
    'Patan', 'Deesa', 'Amreli', 'Mehsana', 'Modasa', 'Himmatnagar', 
    'Dahod', 'Kalol', 'Bhachau', 'Dholka', 'Jetpur', 'Gondal', 
    'Mahuva', 'Lunawada', 'Tharad', 'Visnagar'
  ],
  'Haryana': [
    'Faridabad', 'Gurgaon', 'Hisar', 'Rohtak', 'Panipat', 'Karnal', 
    'Sonipat', 'Yamunanagar', 'Panchkula', 'Bhiwani', 'Bahadurgarh', 
    'Jind', 'Sirsa', 'Thanesar', 'Kaithal', 'Palwal', 'Rewari', 
    'Hansi', 'Narnaul', 'Fatehabad', 'Gohana', 'Tohana', 'Narwana', 
    'Mandi Dabwali', 'Charkhi Dadri', 'Shahbad', 'Pehowa', 'Samalkha', 
    'Pinjore', 'Ladwa', 'Sohna', 'Safidon', 'Taraori', 'Mahendragarh', 
    'Ratia', 'Rania', 'Sarsod'
  ],
  'Himachal Pradesh': [
    'Shimla', 'Dharamshala', 'Mandi', 'Solan', 'Palampur', 'Kullu', 
    'Hamirpur', 'Nahan', 'Una', 'Bilaspur', 'Chamba', 'Sundarnagar', 
    'Baddi', 'Nalagarh', 'Kangra', 'Jogindernagar', 'Rampur', 'Manali', 
    'Parwanoo', 'Dalhousie', 'Keylong', 'Kinnaur', 'Kasauli', 'Sarahan'
  ],
  'Jharkhand': [
    'Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Deoghar', 'Phusro', 
    'Hazaribagh', 'Giridih', 'Ramgarh', 'Medininagar', 'Chirkunda', 
    'Dumka', 'Sahibganj', 'Chaibasa', 'Gumla', 'Godda', 'Lohardaga', 
    'Koderma', 'Pakur', 'Jamtara', 'Rajmahal', 'Mihijam', 'Latehar', 
    'Garhwa', 'Chatra', 'Madhupur', 'Jhumri Tilaiya', 'Chas', 'Ghatshila'
  ],
  'Karnataka': [
    'Bengaluru', 'Mysuru', 'Hubballi', 'Mangaluru', 'Belagavi', 'Davanagere', 
    'Ballari', 'Vijayapura', 'Shivamogga', 'Tumakuru', 'Raichur', 'Bidar', 
    'Hosapete', 'Gadag-Betageri', 'Robertsonpet', 'Hassan', 'Bhadravati', 
    'Chitradurga', 'Udupi', 'Kolar', 'Mandya', 'Chikkamagaluru', 
    'Gangavathi', 'Bagalkot', 'Ranibennur', 'Ramanagara', 'Karwar', 
    'Yadgir', 'Rabkavi Banhatti', 'Shahabad', 'Sirsi', 'Sindhnur', 
    'Tiptur', 'Arsikere', 'Nanjangud', 'Gokak', 'Sira', 'Koppal', 
    'Haveri', 'Channapatna', 'Puttur', 'Ilkal'
  ],
  'Kerala': [
    'Thiruvananthapuram', 'Kochi', 'Kozhikode', 'Thrissur', 'Kollam', 
    'Palakkad', 'Alappuzha', 'Malappuram', 'Kannur', 'Kottayam', 
    'Kasaragod', 'Pathanamthitta', 'Idukki', 'Wayanad', 'Thalassery', 
    'Ponnani', 'Vatakara', 'Kanhangad', 'Payyanur', 'Koyilandy', 
    'Parappanangadi', 'Kalamassery', 'Neyyattinkara', 'Tanur', 
    'Kayamkulam', 'Thrippunithura', 'Muvattupuzha', 'Nedumangad', 
    'Kondotty', 'Tirurangadi', 'Tirur', 'Panoor', 'Nilambur', 
    'Cherthala', 'Perinthalmanna', 'Mattanur', 'Punalur', 'Chalakudy', 
    'Nileshwaram', 'Changanassery', 'Kattappana', 'Pandalam', 
    'Attingal', 'Paravur', 'Kunnamkulam', 'Ottappalam', 'Tiruvalla', 
    'Thodupuzha', 'Perumbavoor', 'Kodungallur'
  ],
  'Madhya Pradesh': [
    'Indore', 'Bhopal', 'Jabalpur', 'Gwalior', 'Ujjain', 'Sagar', 
    'Dewas', 'Satna', 'Ratlam', 'Rewa', 'Murwara', 'Singrauli', 
    'Burhanpur', 'Khandwa', 'Bhind', 'Chhindwara', 'Guna', 'Shivpuri', 
    'Vidisha', 'Chhatarpur', 'Damoh', 'Mandsaur', 'Khargone', 
    'Neemuch', 'Pithampur', 'Hoshangabad', 'Itarsi', 'Sehore', 
    'Betul', 'Seoni', 'Datia', 'Nagda', 'Dhar', 'Tikamgarh'
  ],
  'Maharashtra': [
    'Mumbai', 'Pune', 'Nagpur', 'Thane', 'Nashik', 'Kalyan-Dombivli', 
    'Vasai-Virar', 'Aurangabad', 'Navi Mumbai', 'Solapur', 'Mira-Bhayandar', 
    'Bhiwandi', 'Amravati', 'Nanded-Waghala', 'Kolhapur', 'Ulhasnagar', 
    'Sangli-Miraj', 'Malegaon', 'Akola', 'Latur', 'Dhule', 'Ahmednagar', 
    'Chandrapur', 'Parbhani', 'Jalgaon', 'Bhusawal', 'Panvel', 'Ichalkaranji', 
    'Jalna', 'Ambernath', 'Beed', 'Gondia', 'Satara', 'Barshi', 
    'Yavatmal', 'Achalpur', 'Osmanabad', 'Nandurbar', 'Wardha', 
    'Udgir', 'Hinganghat'
  ],
  'Manipur': [
    'Imphal', 'Thoubal', 'Bishnupur', 'Churachandpur', 'Ukhrul', 
    'Senapati', 'Tamenglong', 'Jiribam', 'Kakching', 'Mayang Imphal', 
    'Moreh', 'Yairipok', 'Lilong', 'Moirang', 'Nambol'
  ],
  'Meghalaya': [
    'Shillong', 'Tura', 'Jowai', 'Nongstoin', 'Williamnagar', 
    'Baghmara', 'Mairang', 'Mawlai', 'Nongpoh', 'Resubelpara', 
    'Cherrapunji', 'Ampati', 'Lawsohtun'
  ],
  'Mizoram': [
    'Aizawl', 'Lunglei', 'Champhai', 'Serchhip', 'Kolasib', 
    'Lawngtlai', 'Saiha', 'Mamit', 'Khawzawl', 'Zawlnuam', 
    'Hnahthial', 'Saitual'
  ],
  'Nagaland': [
    'Kohima', 'Dimapur', 'Mokokchung', 'Tuensang', 'Wokha', 
    'Zunheboto', 'Phek', 'Mon', 'Peren', 'Kiphire', 'Longleng', 
    'Chumukedima', 'Tseminyu'
  ],
  'Odisha': [
    'Bhubaneswar', 'Cuttack', 'Rourkela', 'Brahmapur', 'Sambalpur', 
    'Puri', 'Balasore', 'Bhadrak', 'Baripada', 'Jharsuguda', 
    'Jeypore', 'Bargarh', 'Balangir', 'Paradip', 'Bhawanipatna', 
    'Dhenkanal', 'Barbil', 'Kendujhar', 'Sunabeda', 'Rayagada', 
    'Koraput', 'Talcher', 'Kendrapara', 'Jagatsinghpur', 'Boudh', 
    'Phulbani', 'Basudevpur', 'Jajpur', 'Chandbali', 'Paradeep', 
    'Berhampur', 'Nabarangpur', 'Nuapada', 'Malkangiri', 'Sonepur'
  ],
  'Punjab': [
    'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 
    'Hoshiarpur', 'Mohali', 'Batala', 'Pathankot', 'Moga', 
    'Abohar', 'Malerkotla', 'Khanna', 'Phagwara', 'Muktsar', 
    'Barnala', 'Rajpura', 'Firozpur', 'Kapurthala', 'Faridkot', 
    'Sunam', 'Sangrur', 'Mansa', 'Zira', 'Nangal', 
    'Fazilka', 'Gurdaspur', 'Kharar', 'Rupnagar', 'Nabha', 
    'Tarn Taran', 'Jagraon', 'Gobindgarh', 'Kotkapura', 'Rampura Phul', 
    'Dharamkot', 'Samrala', 'Nawanshahr', 'Budhlada'
  ],
  'Rajasthan': [
    'Jaipur', 'Jodhpur', 'Kota', 'Bikaner', 'Ajmer', 'Udaipur', 
    'Bhilwara', 'Alwar', 'Bharatpur', 'Pali', 'Sikar', 'Tonk', 
    'Barmer', 'Sri Ganganagar', 'Kishangarh', 'Hanumangarh', 'Beawar', 
    'Jhunjhunu', 'Chittorgarh', 'Bhiwadi', 'Churu', 'Sawai Madhopur', 
    'Jaisalmer', 'Baran', 'Pratapgarh', 'Jhalawar', 'Nagaur', 
    'Banswara', 'Dungarpur', 'Dausa', 'Karauli', 'Dholpur', 
    'Rajsamand', 'Sirohi', 'Bundi'
  ],
  'Sikkim': [
    'Gangtok', 'Namchi', 'Gyalshing', 'Mangan', 'Rangpo', 
    'Jorethang', 'Singtam', 'Pakyong', 'Soreng'
  ],
  'Tamil Nadu': [
    'Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 
    'Tirunelveli', 'Tiruppur', 'Erode', 'Vellore', 'Thoothukudi', 
    'Dindigul', 'Thanjavur', 'Ranipet', 'Sivakasi', 'Karur', 
    'Udhagamandalam', 'Hosur', 'Nagercoil', 'Kanchipuram', 'Kumarapalayam', 
    'Karaikkudi', 'Neyveli', 'Cuddalore', 'Kumbakonam', 'Tiruvannamalai', 
    'Pollachi', 'Rajapalayam', 'Gudiyatham', 'Pudukkottai', 'Vaniyambadi', 
    'Ambur', 'Nagapattinam', 'Mettupalayam', 'Arakkonam', 'Virudhunagar', 
    'Aruppukkottai', 'Chidambaram', 'Palani', 'Tirupathur', 'Thiruvallur', 
    'Srivilliputhur', 'Tindivanam', 'Paramakudi', 'Krishnagiri'
  ],
  'Telangana': [
    'Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Ramagundam', 
    'Khammam', 'Mahbubnagar', 'Nalgonda', 'Adilabad', 'Suryapet', 
    'Miryalaguda', 'Jagtial', 'Mancherial', 'Nirmal', 'Peddapalli', 
    'Siddipet', 'Sircilla', 'Vikarabad', 'Wanaparthy', 'Medak', 
    'Nagarkurnool', 'Kamareddy', 'Sangareddy', 'Bhongir', 'Bodhan', 
    'Jangaon', 'Gadwal', 'Kothagudem', 'Tandur', 'Bellampalle'
  ],
  'Tripura': [
    'Agartala', 'Udaipur', 'Dharmanagar', 'Kailasahar', 'Ambassa', 
    'Belonia', 'Khowai', 'Teliamura', 'Sonamura', 'Amarpur', 
    'Sabrum', 'Kamalpur', 'Kumarghat'
  ],
  'Uttar Pradesh': [
    'Lucknow', 'Kanpur', 'Ghaziabad', 'Agra', 'Varanasi', 'Meerut', 
    'Allahabad', 'Bareilly', 'Aligarh', 'Moradabad', 'Saharanpur', 
    'Gorakhpur', 'Noida', 'Firozabad', 'Jhansi', 'Muzaffarnagar', 
    'Mathura', 'Shahjahanpur', 'Rampur', 'Mau', 'Farrukhabad', 
    'Hapur', 'Ayodhya', 'Etawah', 'Mirzapur', 'Bulandshahr', 
    'Sambhal', 'Amroha', 'Hardoi', 'Fatehpur', 'Raebareli', 
    'Orai', 'Sitapur', 'Bahraich', 'Modinagar', 'Unnao', 
    'Jaunpur', 'Lakhimpur', 'Hathras', 'Banda', 'Pilibhit', 
    'Barabanki', 'Khurja', 'Gonda', 'Mainpuri', 'Lalitpur', 
    'Etah', 'Deoria', 'Ujhani', 'Ghazipur', 'Sultanpur', 
    'Azamgarh', 'Bijnor', 'Sahaswan', 'Basti', 'Chandausi', 
    'Akbarpur', 'Ballia', 'Tanda', 'Greater Noida', 'Shikohabad'
  ],
  'Uttarakhand': [
    'Dehradun', 'Haridwar', 'Roorkee', 'Haldwani', 'Rudrapur', 
    'Kashipur', 'Rishikesh', 'Pithoragarh', 'Ramnagar', 'Jaspur', 
    'Kotdwar', 'Manglaur', 'Nainital', 'Mussoorie', 'Tehri', 
    'Pauri', 'Almora', 'Rudraprayag', 'Bageshwar', 'Champawat', 
    'Srinagar', 'Tanakpur', 'Sitarganj', 'Kichha', 'Vikasnagar'
  ],
  'West Bengal': [
    'Kolkata', 'Howrah', 'Durgapur', 'Asansol', 'Siliguri', 
    'Bardhaman', 'Malda', 'Baharampur', 'Habra', 'Kharagpur', 
    'Shantipur', 'Dankuni', 'Dhulian', 'Ranaghat', 'Haldia', 
    'Raiganj', 'Krishnanagar', 'Nabadwip', 'Medinipur', 'Jalpaiguri', 
    'Balurghat', 'Basirhat', 'Bankura', 'Chakdaha', 'Darjeeling', 
    'Alipurduar', 'Purulia', 'Jangipur', 'Bolpur', 'Bangaon', 
    'Cooch Behar', 'Tamluk', 'Bhadreswar', 'Chandannagar', 'Barrackpur', 
    'Bally', 'Serampore', 'Uttarpara', 'Hugli-Chunchura', 'Rajarhat', 
    'Berhampore', 'Baruipur', 'Naihati', 'Rishra', 'Midnapore', 
    'Kanchrapara', 'Bansberia', 'Arambagh', 'Kulti', 'Titagarh'
  ],
  'Andaman and Nicobar Islands': [
    'Port Blair', 'Diglipur', 'Rangat', 'Mayabunder', 'Campbell Bay', 
    'Car Nicobar', 'Nancowry', 'Havelock Island', 'Neil Island'
  ],
  'Chandigarh': ['Chandigarh'],
  'Dadra and Nagar Haveli and Daman and Diu': [
    'Silvassa', 'Daman', 'Diu', 'Naroli', 'Amli', 'Dadra', 
    'Samarvarni', 'Khanvel'
  ],
  'Delhi': [
    'New Delhi', 'Delhi Cantonment', 'Dwarka', 'Rohini', 'Pitampura', 
    'Janakpuri', 'Karol Bagh', 'Lajpat Nagar', 'Saket', 'Vasant Vihar', 
    'Connaught Place', 'Chanakyapuri', 'Greater Kailash', 'Hauz Khas', 
    'Nehru Place', 'Mayur Vihar', 'Preet Vihar', 'Shahdara', 'Narela'
  ],
  'Jammu and Kashmir': [
    'Srinagar', 'Jammu', 'Anantnag', 'Baramulla', 'Sopore', 
    'Kathua', 'Udhampur', 'Punch', 'Rajauri', 'Kupwara', 
    'Budgam', 'Ganderbal', 'Pulwama', 'Shopian', 'Bandipora', 
    'Kulgam', 'Kishtwar', 'Ramban', 'Reasi', 'Doda', 
    'Samba', 'Badgam', 'Handwara', 'Bijbehara', 'Kokernag'
  ],
  'Ladakh': [
    'Leh', 'Kargil', 'Nubra', 'Zanskar', 'Drass', 
    'Khaltse', 'Nyoma', 'Sankoo'
  ],
  'Lakshadweep': [
    'Kavaratti', 'Agatti', 'Amini', 'Andrott', 'Minicoy', 
    'Kalpeni', 'Kadmat', 'Kiltan', 'Chetlat', 'Bitra'
  ],
  'Puducherry': [
    'Puducherry', 'Karaikal', 'Yanam', 'Mahe', 'Ozhukarai', 
    'Villianur', 'Ariankuppam', 'Kurumbapet', 'Mangalam', 
    'Bahour', 'Nettapakkam'
  ]
};

export const CITY_TYPE_OPTIONS = [
  { value: 'city', label: 'City/Town' },
  { value: 'manual', label: 'Village/Manual Entry' }
] as const;
