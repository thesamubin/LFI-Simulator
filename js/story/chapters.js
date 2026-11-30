window.LFI = window.LFI || {};

(function () {
    const CHAPTERS = [
        {
            id: 'ch1',
            num: 1,
            os: 'linux',
            title: {
                bn: 'Welcome, Intern!',
                en: 'Welcome, Intern!'
            },
            goalSummary: {
                bn: 'Normal website browse kore dekho URL-e ?page= kivabe kaj kore.',
                en: 'Browse normal pages and notice how ?page= changes.'
            },
            intro: {
                bn: [
                    'Assalamu Alaikum! Ami Rina Apu. ArenaWebSec-e security intern hishebe welcome! Ajke amader target holo ei company portal-ta audit kora.',
                    'Mon diye bhabo: ei web server-ta ekjon <span class="gloss" data-term="webroot">Library Receptionist</span>-er moto. Tumi jokhon kono page-e click koro, URL-e <code class="text-emerald-300 font-mono">?page=...</code> diye server-ke bolo kon file-ta ene dite hobe.',
                    'Prothome 2-ta normal menu page (Home chara, jemon Services ba About) click kore dekho URL-ta kivabe change hoy!'
                ],
                en: [
                    'Welcome to ArenaWebSec! I am Rina Apu, your security mentor. Today we are auditing this company web portal.',
                    'Think of the server like a <span class="gloss" data-term="webroot">Library Receptionist</span>. When you click a link, the URL sends <code class="text-emerald-300 font-mono">?page=...</code> asking the server to fetch that file.',
                    'Start by clicking 2 different navigation pages (other than Home, like Services and About) and watch the URL bar!'
                ]
            },
            objectives: [
                {
                    id: 'ch1_nav_other',
                    text: {
                        bn: 'Home chara onno kono menu page open koro',
                        en: 'Open any navigation page other than Home'
                    },
                    check: (evt) => evt.type === 'request' && evt.r.isNavPage && evt.r.paramValue !== 'home.php'
                },
                {
                    id: 'ch1_two_pages',
                    text: {
                        bn: 'Mot 2-ta alada menu page visit koro',
                        en: 'Visit 2 different navigation pages'
                    },
                    check: (evt, state) => {
                        if (evt.type === 'request' && evt.r.isNavPage && evt.r.paramValue !== 'home.php') {
                            if (!state.visited) state.visited = new Set();
                            state.visited.add(evt.r.paramValue);
                        }
                        return Boolean(state.visited && state.visited.size >= 2);
                    }
                }
            ],
            hints: {
                bn: [
                    'Browser-er uporer white navigation bar-e Services, About ba Contact link ache.',
                    'Je kono duto alada link (e.g. Services ar About) click koro ar URL bar lokkho koro.',
                    'Link click korle URL-e ?page=services.php ebong ?page=about.php asha matro objective complete hobe.'
                ],
                en: [
                    'Look at the navigation menu inside the white simulated website (Services, About, Contact).',
                    'Click two different menu links and watch how the ?page= parameter updates.',
                    'Clicking Services then About satisfies both objectives.'
                ]
            },
            quiz: [
                {
                    q: {
                        bn: 'Kon URL parameter server-ke bole kon file load korte hobe?',
                        en: 'Which URL parameter tells the server which file to load?'
                    },
                    options: {
                        bn: ['page', 'http', 'index'],
                        en: ['page', 'http', 'index']
                    },
                    answer: 0,
                    explain: {
                        bn: 'URL-er ?page=services.php theke $_GET["page"] value niye server file include kore.',
                        en: 'The server reads $_GET["page"] from ?page=... to decide which file to include.'
                    }
                },
                {
                    q: {
                        bn: 'PHP-r include($page) function ki kore?',
                        en: 'What does PHP include($page) do?'
                    },
                    options: {
                        bn: [
                            'Sudhu browser-er title change kore',
                            'Server-e dewa path-er file-ta load/run kore',
                            'Database theke user delete kore'
                        ],
                        en: [
                            'Only changes the browser title',
                            'Loads and runs the specified file on the server',
                            'Deletes users from the database'
                        ]
                    },
                    answer: 1,
                    explain: {
                        bn: 'include($page) directly file system theke file-ta tene ene server-e execute/render kore.',
                        en: 'include($page) loads the target file from the filesystem and executes or outputs it.'
                    }
                }
            ],
            success: {
                bn: 'Darun! Tumi bujhe gecho je ?page= parameter-ta directly server-er include()-e jacche. Ebar dekhi wrong file dile server ki bole!',
                en: 'Great start! You saw that ?page= goes straight to include(). Next, let us see what happens when we ask for a missing file.'
            }
        },
        {
            id: 'ch2',
            num: 2,
            os: 'linux',
            title: {
                bn: 'Error Message Sob Bole Dey',
                en: 'Error Message Leaks Everything'
            },
            goalSummary: {
                bn: 'Ekta non-existent file request kore PHP warning theke web root path ber koro.',
                en: 'Request a missing file to discover the server web root from the error.'
            },
            intro: {
                bn: [
                    'Bhabo toh, receptionist-ke jodi emon ekta boi-er naam bolo ja shelf-e nei — she bhule bole dite pare she kon shelf-e khujche!',
                    'URL bar-e <code class="text-emerald-300 font-mono">?page=</code> er pore emon ekta file naam likhe Enter dao ja server-e nei (jemon <code class="text-amber-300 font-mono">hello.php</code>).'
                ],
                en: [
                    'If you ask the receptionist for a book that does not exist, they might accidentally tell you which shelf they are standing at!',
                    'Edit the URL bar after <code class="text-emerald-300 font-mono">?page=</code> to a non-existent filename like <code class="text-amber-300 font-mono">hello.php</code> and press Enter.'
                ]
            },
            objectives: [
                {
                    id: 'ch2_missing',
                    text: {
                        bn: 'Emon ekta file request koro ja exists kore na (PHP Warning dekho)',
                        en: 'Request a non-existent file to trigger a PHP Warning'
                    },
                    check: (evt) => evt.type === 'request' && evt.r.kind === 'not_found'
                }
            ],
            hints: {
                bn: [
                    'Browser-er uporer dark URL input box-e click kore page= er porer text change koro.',
                    'http://arenawebsec.lab/index.php?page=hello.php likhe Enter press koro.',
                    'Yellow/amber PHP Warning box asle Path Visualizer ar error path-ta mon diye poro!'
                ],
                en: [
                    'Click inside the URL address bar at the top of the simulated browser.',
                    'Change the end to ?page=hello.php and press Enter.',
                    'Read the amber PHP Warning to see the exact file path on the server.'
                ]
            },
            quiz: [
                {
                    q: {
                        bn: 'PHP Warning error-ta amader kon secret path reveal kore dilo?',
                        en: 'What important server path did the PHP Warning reveal?'
                    },
                    options: {
                        bn: [
                            'Web root path (/var/www/html)',
                            'Admin-er Wi-Fi password',
                            'User-er browser history'
                        ],
                        en: [
                            'The web root path (/var/www/html)',
                            'The admin Wi-Fi password',
                            'The user browser history'
                        ]
                    },
                    answer: 0,
                    explain: {
                        bn: 'Error boleche "/var/www/html/index.php on line 4" — mane amra 3 folder bhetore achi!',
                        en: 'The warning mentions "/var/www/html/index.php", revealing our exact starting folder!'
                    }
                },
                {
                    q: {
                        bn: '/var/www/html theke root directory (/) porjonto jete koybar "../" dite hobe?',
                        en: 'How many "../" steps are needed to go from /var/www/html up to / ?'
                    },
                    options: {
                        bn: ['1 bar', '2 bar', '3 bar'],
                        en: ['1 time', '2 times', '3 times']
                    },
                    answer: 2,
                    explain: {
                        bn: 'html (1) -> www (2) -> var (3) -> / (root). Tai 3 bar "../" lagbe!',
                        en: 'html (1) -> www (2) -> var (3) -> /. You need 3 "../" steps!'
                    }
                }
            ],
            success: {
                bn: 'Exactly! Error message thekei amra jene gelam website-ta /var/www/html-e ache. Ebar amra shelf theke beriye asbo!',
                en: 'Spot on! Now we know the web root is /var/www/html (3 levels deep). Time to climb out!'
            }
        },
        {
            id: 'ch3',
            num: 3,
            os: 'linux',
            title: {
                bn: 'Climbing Out with ../',
                en: 'Climbing Out with ../'
            },
            goalSummary: {
                bn: 'Directory traversal (../) use kore /etc/passwd read koro.',
                en: 'Use directory traversal (../) to read /etc/passwd.'
            },
            intro: {
                bn: [
                    'Ekhon <span class="gloss" data-term="traversal">Directory Traversal (../)</span> use korar shomoy! Protita <code class="text-rose-300 font-mono">../</code> receptionist-ke ek shelf pichone niye jay.',
                    'Amra achi <code class="text-cyan-300 font-mono">/var/www/html</code>-e. Root <code class="text-cyan-300 font-mono">/</code>-e giye <code class="text-emerald-300 font-mono">/etc/passwd</code> read koro! Niche Path Visualizer-e protita step dekhte paba.'
                ],
                en: [
                    'Now let us use <span class="gloss" data-term="traversal">Directory Traversal (../)</span>! Each <code class="text-rose-300 font-mono">../</code> tells the receptionist to step back one folder.',
                    'We start at <code class="text-cyan-300 font-mono">/var/www/html</code>. Climb out to <code class="text-cyan-300 font-mono">/</code> and read <code class="text-emerald-300 font-mono">/etc/passwd</code>. Watch the Path Visualizer under the URL bar!'
                ]
            },
            objectives: [
                {
                    id: 'ch3_passwd',
                    text: {
                        bn: 'LFI diye /etc/passwd file-ta read koro',
                        en: 'Read /etc/passwd via LFI'
                    },
                    check: (evt) => evt.type === 'request' && evt.r.found && evt.r.resolvedPath === '/etc/passwd'
                }
            ],
            hints: {
                bn: [
                    'Web root /var/www/html-e koyta folder ache gune dekho (3-ta).',
                    'Step gulo: ../ (html pop -> /var/www), ../ (www pop -> /var), ../ (var pop -> /). Tarpor etc/passwd.',
                    'URL bar-e ?page=../../../etc/passwd likhe Enter press koro!'
                ],
                en: [
                    'Count how many folders deep /var/www/html is from / (3 folders).',
                    'Each ../ pops one folder: html -> www -> var -> /. Then add etc/passwd.',
                    'Enter ?page=../../../etc/passwd in the URL bar!'
                ]
            },
            quiz: [
                {
                    q: {
                        bn: '../../etc/passwd (2-ta ../) dile keno fail kore?',
                        en: 'Why does ../../etc/passwd (only two ../) fail?'
                    },
                    options: {
                        bn: [
                            'Eta /var-e giye thame ar /var/etc/passwd khoje',
                            'Linux-e /etc/passwd namer kono file nei',
                            'Browser 2-tar beshi dot allow kore na'
                        ],
                        en: [
                            'It stops at /var and looks for /var/etc/passwd',
                            'Linux does not have an /etc/passwd file',
                            'Browsers block two dots'
                        ]
                    },
                    answer: 0,
                    explain: {
                        bn: 'html ar www pop howar por /var-e thake, tai /var/etc/passwd khoje ja nei.',
                        en: 'Popping html and www leaves you at /var, so it looks for /var/etc/passwd which does not exist.'
                    }
                },
                {
                    q: {
                        bn: '/etc/passwd file-e ki thake?',
                        en: 'What does /etc/passwd contain?'
                    },
                    options: {
                        bn: [
                            'Website-er CSS styles',
                            'Linux system user account-er list',
                            'Sudhu root password plaintext-e'
                        ],
                        en: [
                            'Website CSS styles',
                            'The Linux system user account list',
                            'Only plaintext root passwords'
                        ]
                    },
                    answer: 1,
                    explain: {
                        bn: 'Ekhane user accounts list (root, www-data, bob, alice) ar tader home folder path thake.',
                        en: 'It lists system user accounts (root, www-data, bob, alice) and their home directories.'
                    }
                }
            ],
            success: {
                bn: 'BINGO! /etc/passwd theke amra pelam server-e "bob" ar "alice" namer user ache! Ebar tader folder-e ki ache khuje dekhi.',
                en: 'Awesome! From /etc/passwd we learned there are users named "bob" and "alice". Let us explore their files next!'
            }
        },
        {
            id: 'ch4',
            num: 4,
            os: 'linux',
            title: {
                bn: 'Treasure Hunt (Sensitive Files)',
                en: 'Treasure Hunt (Sensitive Files)'
            },
            goalSummary: {
                bn: 'Bob-er user.txt flag ebong proc/self/environ secrets khuje ber koro.',
                en: 'Find Bob\'s user.txt flag and secrets in proc/self/environ.'
            },
            intro: {
                bn: [
                    '/etc/passwd theke amra dekhlam Bob-er home folder holo <code class="text-cyan-300 font-mono">/home/bob</code>! Left side-er File Tree-te dekho <code class="text-amber-300 font-mono">user.txt</code> ache.',
                    'Sathe Linux-er <code class="text-cyan-300 font-mono">/proc/self/environ</code> file-e process-er environment variables thake. Browser theke dutoi read koro! (Note: Story Mode-e terminal diye flag cat kora locked!)'
                ],
                en: [
                    '/etc/passwd showed Bob\'s home folder is <code class="text-cyan-300 font-mono">/home/bob</code>. Check the File Tree — <code class="text-amber-300 font-mono">user.txt</code> is right there!',
                    'Also check <code class="text-cyan-300 font-mono">/proc/self/environ</code> which often holds process environment secrets. Read both through the browser! (Terminal shortcut for flags is locked in Story Mode.)'
                ]
            },
            objectives: [
                {
                    id: 'ch4_user_flag',
                    text: {
                        bn: 'Browser-e LFI diye /home/bob/user.txt flag capture koro',
                        en: 'Capture the /home/bob/user.txt flag via browser LFI'
                    },
                    check: (evt) => evt.type === 'request' && evt.r.found && evt.r.flag === 'cw{user_access_level_1}'
                },
                {
                    id: 'ch4_environ',
                    text: {
                        bn: '/proc/self/environ read kore DB secrets dekho',
                        en: 'Read /proc/self/environ to inspect DB secrets'
                    },
                    check: (evt) => evt.type === 'request' && evt.r.found && evt.r.resolvedPath === '/proc/self/environ'
                }
            ],
            hints: {
                bn: [
                    '/var/www/html theke root /-e jete 3-ta ../ lage, tarpor home/bob/user.txt ba proc/self/environ.',
                    'Prothome ?page=../../../home/bob/user.txt try koro.',
                    'Tarpor ?page=../../../proc/self/environ try koro!'
                ],
                en: [
                    'Climb 3 levels up from /var/www/html, then point to home/bob/user.txt or proc/self/environ.',
                    'First try ?page=../../../home/bob/user.txt.',
                    'Then try ?page=../../../proc/self/environ.'
                ]
            },
            quiz: [
                {
                    q: {
                        bn: '/proc/self/environ theke ki dhoroner sensitive data leak hoyeche?',
                        en: 'What kind of sensitive data leaked from /proc/self/environ?'
                    },
                    options: {
                        bn: [
                            'Environment variables jemon DB_USER, DB_PASS, SECRET_KEY',
                            'User-er desktop wallpaper',
                            'Linux kernel source code'
                        ],
                        en: [
                            'Environment variables like DB_USER, DB_PASS, and SECRET_KEY',
                            'User desktop wallpapers',
                            'Linux kernel source code'
                        ]
                    },
                    answer: 0,
                    explain: {
                        bn: 'Web server process-er environment-e thaka DB_HOST, DB_USER, DB_PASS ar SECRET_KEY leak hoyeche!',
                        en: 'Process environment variables containing DB_HOST, DB_USER, DB_PASS, and SECRET_KEY were exposed!'
                    }
                },
                {
                    q: {
                        bn: 'DB_PASS ar SECRET_KEY leak hole real system-e ki impact hote pare?',
                        en: 'What is the real-world impact if DB_PASS and SECRET_KEY leak?'
                    },
                    options: {
                        bn: [
                            'Kono somossa nei',
                            'Attacker database-e login korte ba session token forge korte pare',
                            'Computer-er monitor off hoye jay'
                        ],
                        en: [
                            'No impact at all',
                            'An attacker could access the database or forge session tokens',
                            'The monitor turns off'
                        ]
                    },
                    answer: 1,
                    explain: {
                        bn: 'Database credentials ar secret key diye attacker full customer data access korte pare.',
                        en: 'With database credentials and secret keys, attackers can compromise data and sessions.'
                    }
                }
            ],
            success: {
                bn: 'Prothom Class Work flag captured! Kintu ebar ekta twist: web root-er bhetorei ekta config.php ache — sheta normal include korle ki hoy dekho!',
                en: 'First flag captured! Now for a twist: there is a config.php right inside the web folder. Let us see what happens when we include it!'
            }
        },
        {
            id: 'ch5',
            num: 5,
            os: 'linux',
            title: {
                bn: 'Why is config.php Empty?',
                en: 'Why is config.php Empty?'
            },
            goalSummary: {
                bn: 'php://filter Base64 wrapper use kore config.php-er source code read ar decode koro.',
                en: 'Use php://filter Base64 wrapper to read and decode config.php source.'
            },
            intro: {
                bn: [
                    'Web root-er bhetore <code class="text-purple-300 font-mono">config.php</code> file-ta ache, jekhane database password thake. Kintu tumi jodi direct <code class="text-emerald-300 font-mono">?page=config.php</code> dao, PHP sheta run kore dibe — screen-e source code dekhabe na!',
                    'Tai amra <span class="gloss" data-term="wrapper">PHP Wrapper (php://filter)</span> diye file-ta run howar agei <span class="gloss" data-term="base64">Base64</span> encode kore nibo, tarpor Decode korbo!'
                ],
                en: [
                    'Inside the web folder there is <code class="text-purple-300 font-mono">config.php</code>. If you request <code class="text-emerald-300 font-mono">?page=config.php</code> directly, PHP executes it on the server instead of showing source code!',
                    'We can bypass execution using a <span class="gloss" data-term="wrapper">PHP Wrapper (php://filter)</span> to <span class="gloss" data-term="base64">Base64</span>-encode the source before PHP runs it, then decode it!'
                ]
            },
            objectives: [
                {
                    id: 'ch5_exec',
                    text: {
                        bn: 'Prothome ?page=config.php try kore server execution behavior dekho',
                        en: 'First try ?page=config.php to see server execution'
                    },
                    check: (evt) => evt.type === 'request' && evt.r.kind === 'php_exec' && evt.r.paramValue.includes('config.php')
                },
                {
                    id: 'ch5_filter',
                    text: {
                        bn: 'php://filter Base64 wrapper diye config.php read koro',
                        en: 'Read config.php using php://filter Base64 wrapper'
                    },
                    check: (evt) => evt.type === 'request' && evt.r.kind === 'base64' && evt.r.base64Resource.includes('config.php')
                },
                {
                    id: 'ch5_decode',
                    text: {
                        bn: '"Decode Base64 Source" button click kore raw PHP code dekho',
                        en: 'Click "Decode Base64 Source" to view the raw PHP code'
                    },
                    check: (evt) => evt.type === 'decode'
                }
            ],
            hints: {
                bn: [
                    'Step 1: URL bar-e ?page=config.php likhe Enter dao.',
                    'Step 2: Screen-er blue "Read Source via php://filter" button click koro (othoba php://filter/convert.base64-encode/resource=config.php dao).',
                    'Step 3: Base64 output box-er niche "Decode Base64 Source" button-e click koro!'
                ],
                en: [
                    'Step 1: Enter ?page=config.php in the URL bar.',
                    'Step 2: Click the "Read Source via php://filter" button (or enter php://filter/convert.base64-encode/resource=config.php).',
                    'Step 3: Click "Decode Base64 Source" below the encoded output!'
                ]
            },
            quiz: [
                {
                    q: {
                        bn: 'Direct ?page=config.php dile source code dekhay na keno?',
                        en: 'Why does ?page=config.php not display the PHP source code directly?'
                    },
                    options: {
                        bn: [
                            'PHP code server-e execute hoye jay, raw code browser-e pathay na',
                            'File-ta delete hoye geche',
                            'Browser PHP read korte pare na'
                        ],
                        en: [
                            'PHP executes on the server instead of sending raw source code',
                            'The file is deleted',
                            'Browsers cannot display text'
                        ]
                    },
                    answer: 0,
                    explain: {
                        bn: 'include() PHP tag (<?php ... ?>) dekhle sheta execute kore; echo na thakle output blank hoy.',
                        en: 'include() executes PHP blocks on the server; without echo/HTML output, nothing is printed.'
                    }
                },
                {
                    q: {
                        bn: 'php://filter/convert.base64-encode use korle code run hoy na keno?',
                        en: 'Why does php://filter/convert.base64-encode prevent PHP from executing the file?'
                    },
                    options: {
                        bn: [
                            'Eta code-ke Base64 text-e convert kore dey, tai <?php tag thake na',
                            'Eta server restart kore dey',
                            'Eta file-er permission change kore'
                        ],
                        en: [
                            'It encodes the bytes to Base64 text before PHP parses <?php tags',
                            'It restarts the server',
                            'It changes file permissions'
                        ]
                    },
                    answer: 0,
                    explain: {
                        bn: 'Base64 text-e kono "<?php" tag na thakay PHP sheta execute na kore plain text hishebe print kore dey.',
                        en: 'Once Base64-encoded, there are no <?php tags left, so PHP outputs the encoded string directly.'
                    }
                }
            ],
            success: {
                bn: 'Awesome! Tumi PHP source code dump korteo sikhe gecho. Ebar dekhi ArenaWebSec-er Windows Server-e LFI kivabe kaj kore!',
                en: 'Awesome! You just bypassed PHP execution to read source code. Now let us cross over to ArenaWebSec\'s Windows Server!'
            }
        },
        {
            id: 'ch6',
            num: 6,
            os: 'windows',
            title: {
                bn: 'Crossing Over to Windows',
                en: 'Crossing Over to Windows'
            },
            goalSummary: {
                bn: 'Windows IIS portal-e backslash (..\\) use kore C:\\Windows\\win.ini read koro.',
                en: 'Use Windows traversal (..\\) to read C:\\Windows\\win.ini.'
            },
            intro: {
                bn: [
                    'Amra ekhon Windows Server 2019-e switch korechi! Ekhane web root holo <code class="text-cyan-300 font-mono">C:\\xampp\\htdocs</code> (2 folder deep) ebong parameter-ta holo <code class="text-emerald-300 font-mono">?file=</code>.',
                    'Windows-e <code class="text-rose-300 font-mono">..\\</code> ar <code class="text-rose-300 font-mono">../</code> dutoi kaj kore, ar file name <strong>case-insensitive</strong>! Ebar <code class="text-amber-300 font-mono">C:\\Windows\\win.ini</code> read koro.'
                ],
                en: [
                    'We just switched to Windows Server 2019! Here the web root is <code class="text-cyan-300 font-mono">C:\\xampp\\htdocs</code> (2 folders deep) and the URL parameter is <code class="text-emerald-300 font-mono">?file=</code>.',
                    'Windows accepts both <code class="text-rose-300 font-mono">..\\</code> and <code class="text-rose-300 font-mono">../</code>, and paths are <strong>case-insensitive</strong>! Try reading <code class="text-amber-300 font-mono">C:\\Windows\\win.ini</code>.'
                ]
            },
            objectives: [
                {
                    id: 'ch6_winini',
                    text: {
                        bn: 'LFI diye C:\\Windows\\win.ini file-ta read koro',
                        en: 'Read C:\\Windows\\win.ini via LFI'
                    },
                    check: (evt) => evt.type === 'request' && evt.r.found && evt.r.resolvedPath.toLowerCase() === 'c:\\windows\\win.ini'
                }
            ],
            hints: {
                bn: [
                    'C:\\xampp\\htdocs theke C:\\-e jete kompokkhe 2-ta ..\\ lagbe (beshi dileo C:\\-e thame).',
                    'Tarpor Windows\\win.ini add koro.',
                    'URL bar-e ?file=..\\..\\..\\..\\Windows\\win.ini (ba ..\\..\\Windows\\win.ini) likhe Enter dao!'
                ],
                en: [
                    'From C:\\xampp\\htdocs you need at least 2 ..\\ steps to reach C:\\ (extra ..\\ safely stop at C:\\).',
                    'Append Windows\\win.ini after the traversal steps.',
                    'Enter ?file=..\\..\\..\\..\\Windows\\win.ini in the URL bar!'
                ]
            },
            quiz: [
                {
                    q: {
                        bn: 'Windows server-e WIN.INI ar win.ini ki alada file?',
                        en: 'On a Windows server, are WIN.INI and win.ini treated as different files?'
                    },
                    options: {
                        bn: [
                            'Na, Windows filesystem case-insensitive (duto eki file)',
                            'Hya, Linux-er moto strictly case-sensitive',
                            'Sudhu uppercase kaj kore'
                        ],
                        en: [
                            'No, Windows filesystems are case-insensitive (same file)',
                            'Yes, strictly case-sensitive like Linux',
                            'Only uppercase works'
                        ]
                    },
                    answer: 0,
                    explain: {
                        bn: 'Windows NTFS case-insensitive, tai Windows\\win.ini ar windows\\WIN.INI eki file load kore.',
                        en: 'Windows NTFS is case-insensitive, so Windows\\win.ini and windows\\WIN.INI resolve to the same file.'
                    }
                },
                {
                    q: {
                        bn: 'Windows PHP-te path separator hishebe ki kaj kore?',
                        en: 'Which path separators work in PHP on Windows?'
                    },
                    options: {
                        bn: [
                            'Backslash (\\) ebong Forward slash (/) dutoi',
                            'Sudhu backslash (\\)',
                            'Sudhu colon (:)'
                        ],
                        en: [
                            'Both backslash (\\) and forward slash (/)',
                            'Only backslash (\\)',
                            'Only colon (:)'
                        ]
                    },
                    answer: 0,
                    explain: {
                        bn: 'Windows PHP engine \\ ebong / duto separator-i path resolve korte pare.',
                        en: 'PHP on Windows accepts both \\ and / as directory separators.'
                    }
                }
            ],
            success: {
                bn: 'Shabash! Tumi Linux ebong Windows duto OS-ei LFI exploit bujhe gecho. Ebar final boss flag capture korar pala!',
                en: 'Awesome! You mastered LFI on both Linux and Windows. Now it is time for the final boss flag!'
            }
        },
        {
            id: 'ch7',
            num: 7,
            os: 'linux',
            title: {
                bn: 'Final Boss: root.txt',
                en: 'Final Boss: root.txt'
            },
            goalSummary: {
                bn: 'Linux server-e /root/root.txt read kore final flag capture koro.',
                en: 'Read /root/root.txt on the Linux server to capture the final flag.'
            },
            intro: {
                bn: [
                    'Amra abar Linux server-e fire eshechi. Ekhane <code class="text-amber-300 font-mono">/root/root.txt</code> file-e final flag lukano ache!',
                    'Real server-e web user (<code class="text-slate-200 font-mono">www-data</code>)-er normally <code class="text-slate-200 font-mono">/root</code> porar permission thake na — kintu ei lab server-e excessive permission misconfiguration ache. Cholo check kori!'
                ],
                en: [
                    'We are back on the Linux server! The final flag is hidden in <code class="text-amber-300 font-mono">/root/root.txt</code>.',
                    'On a properly hardened server, the web user (<code class="text-slate-200 font-mono">www-data</code>) cannot read <code class="text-slate-200 font-mono">/root</code>, but this simulated server has misconfigured permissions. Let us verify!'
                ]
            },
            objectives: [
                {
                    id: 'ch7_root_flag',
                    text: {
                        bn: 'Browser LFI diye /root/root.txt (cw{root_privilege_escalation_master}) capture koro',
                        en: 'Capture /root/root.txt (cw{root_privilege_escalation_master}) via browser LFI'
                    },
                    check: (evt) => evt.type === 'request' && evt.r.found && evt.r.flag === 'cw{root_privilege_escalation_master}'
                }
            ],
            hints: {
                bn: [
                    '/var/www/html theke 3-ta ../ diye root /-e jao, tarpor root/root.txt.',
                    'Path-ta hobe ../../../root/root.txt.',
                    'URL bar-e ?page=../../../root/root.txt likhe Enter press koro!'
                ],
                en: [
                    'Climb 3 levels up from /var/www/html to /, then enter root/root.txt.',
                    'The relative path is ../../../root/root.txt.',
                    'Enter ?page=../../../root/root.txt in the URL bar!'
                ]
            },
            quiz: [
                {
                    q: {
                        bn: 'Web server theke /root/root.txt pora gelo keno?',
                        en: 'Why was the web server able to read /root/root.txt here?'
                    },
                    options: {
                        bn: [
                            'Excessive file permissions / misconfiguration-er karone',
                            'Karon /root folder sobar jonno public thaka dorkar',
                            'HTML file auto root access dey'
                        ],
                        en: [
                            'Because of excessive file permissions / server misconfiguration',
                            'Because /root is supposed to be public',
                            'HTML files grant automatic root access'
                        ]
                    },
                    answer: 0,
                    explain: {
                        bn: 'LFI vuln-er sathe misconfigured permissions thakle sensitive privileged files leak hoye jay. Ei lab-e defense sikhanor jonno eta simulated.',
                        en: 'Combining LFI with overly permissive file access exposes privileged files. Principle of least privilege is vital!'
                    }
                }
            ],
            success: {
                bn: '2/2 Flags Captured! Note: Ei simulation-e web server misconfigured chilo bole /root/root.txt read kora geche. Ebar amra attacker theke DEFENDER hoye bug-ta fix korbo!',
                en: '2/2 Flags Captured! Note: In this simulation the web server is misconfigured to allow reading root files. Next, switch hats to DEFENDER and patch this bug!'
            }
        },
        {
            id: 'ch8',
            num: 8,
            os: 'linux',
            title: {
                bn: 'Defender Mode (Patch & Replay)',
                en: 'Defender Mode (Patch & Replay)'
            },
            goalSummary: {
                bn: 'Security patch select kore attacker payloads replay koro ebong sob attack block koro.',
                en: 'Apply security patches, replay the attack payloads, and verify the safest fix.'
            },
            intro: {
                bn: [
                    'Audit shesh — ebar patch korar pala! Niche 4-ta code option ache: <span class="gloss" data-term="allowlist">Allow-list</span>, <span class="gloss" data-term="basename">basename()</span>, ar <span class="gloss" data-term="realpath">realpath()</span>.',
                    'Protita patch select kore <strong>Replay Attacks</strong> run kore dekho konta sob attack block kore ar kontay gap theke jay! Sobcheye safe patch diye replay pass korlei tumi intern certificate pabe.'
                ],
                en: [
                    'Audit complete — now let us fix the code! Below are patch options: <span class="gloss" data-term="allowlist">Allow-list</span>, <span class="gloss" data-term="basename">basename()</span>, and <span class="gloss" data-term="realpath">realpath()</span>.',
                    'Try selecting patches and clicking <strong>Replay Attacks</strong> to compare how each behaves! Lock down all attacks with the safest fix (Allow-list) to earn your certificate.'
                ]
            },
            objectives: [
                {
                    id: 'ch8_apply_patch',
                    text: {
                        bn: 'Je kono ekta security patch apply koro',
                        en: 'Apply any security patch'
                    },
                    check: (evt) => evt.type === 'patch' && evt.patch && evt.patch !== 'none'
                },
                {
                    id: 'ch8_replay_block',
                    text: {
                        bn: 'Replay Attacks chaliye kompokkhe ekta attack block koro',
                        en: 'Run Replay Attacks and block at least one attack'
                    },
                    check: (evt) => {
                        if (evt.type !== 'replay' || !Array.isArray(evt.results)) return false;
                        return evt.results.some(item => item.payload !== 'about.php' && item.status === 'blocked');
                    }
                },
                {
                    id: 'ch8_allowlist_pass',
                    text: {
                        bn: 'Allow-list active rekhe Replay-te sob attack BLOCKED ar about.php OK dekhao',
                        en: 'With Allow-list active, run Replay so all attacks are BLOCKED and about.php is OK'
                    },
                    check: (evt) => {
                        if (evt.type !== 'replay' || evt.patch !== 'allowlist' || !Array.isArray(evt.results)) return false;
                        const attacksClean = evt.results
                            .filter(item => item.payload !== 'about.php')
                            .every(item => item.status === 'blocked');
                        const aboutOk = evt.results.some(item => item.payload === 'about.php' && item.status === 'ok');
                        return attacksClean && aboutOk;
                    }
                }
            ],
            hints: {
                bn: [
                    'Defender cards theke ekta patch (jemon basename() ba realpath()) select kore behavior dekho.',
                    'Tarpor "Replay Attacks" button click kore comparison table dekho.',
                    'Final-e "Allow-list" select kore abar "Replay Attacks" click korlei sob attack BLOCKED hobe!'
                ],
                en: [
                    'Select a patch card (like basename() or realpath()) to see how the Server Code changes.',
                    'Click "Replay Attacks" to test all 5 payloads at once.',
                    'Select "Allow-list" and click "Replay Attacks" to block every attack while keeping about.php working!'
                ]
            },
            quiz: [
                {
                    q: {
                        bn: 'LFI bondho korar sobcheye safe ar recommended poddhoti konta?',
                        en: 'Which is the safest recommended fix to prevent LFI?'
                    },
                    options: {
                        bn: [
                            'Strict Allow-list (sudhu approved page names allow kora)',
                            'Error message lukiye rakha',
                            'URL-e sudhu "../" string replace kora'
                        ],
                        en: [
                            'Strict Allow-list (allowing only pre-approved page names)',
                            'Simply hiding error messages',
                            'Naive string replace on "../"'
                        ]
                    },
                    answer: 0,
                    explain: {
                        bn: 'Strict Allow-list user input-ke kokhono arbitrary path hishebe filesystem-e jete dey na.',
                        en: 'An allow-list guarantees user input can never reach unintended files or stream wrappers.'
                    }
                },
                {
                    q: {
                        bn: 'Sudhu basename() use korle ki durbolota theke jay?',
                        en: 'What weakness remains if you only use basename()?'
                    },
                    options: {
                        bn: [
                            'Same folder-er sensitive file (jemon config.php) ekhono include/execute hote pare',
                            'Eta website-er CSS bhenge dey',
                            'Eta /etc/passwd allow kore dey'
                        ],
                        en: [
                            'Files in the same folder (like config.php) can still be included/executed',
                            'It breaks website CSS',
                            'It still allows /etc/passwd'
                        ]
                    },
                    answer: 0,
                    explain: {
                        bn: 'basename("config.php") = "config.php", tai web root-er bhetorer config.php ekhono include hoye execute hoy!',
                        en: 'basename("config.php") returns "config.php", so same-directory scripts are still included!'
                    }
                }
            ],
            success: {
                bn: 'Oshadharon! Tumi attack theke defense porjonto puro LFI lifecycle master korecho. Tomar Intern Certificate ready!',
                en: 'Outstanding! You mastered the entire LFI lifecycle from discovery to defense. Your Intern Certificate is ready!'
            }
        }
    ];

    function getById(id) {
        return CHAPTERS.find(c => c.id === id) || CHAPTERS[0];
    }

    LFI.Chapters = {
        LIST: CHAPTERS,
        getById
    };
})();
