/**
 * Git Visual Guide - UI Logic & Lesson Management
 */

document.addEventListener('DOMContentLoaded', () => {
    const visualizer = new GitVisualizer('git-tree-svg');
    
    // UI Elements
    const tabs = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    const lessonList = document.getElementById('lesson-list');
    const cheatsheetContent = document.getElementById('cheatsheet-content');
    const terminalOutput = document.getElementById('terminal-output');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const progressBar = document.getElementById('progress-bar');
    const lessonTitle = document.getElementById('current-lesson-title');
    const lessonDesc = document.getElementById('current-lesson-desc');
    const toast = document.getElementById('toast');

    // State
    let currentLesson = null;
    let currentStepIndex = 0;

    // Data: Lessons
    const lessons = [
        {
            id: 'basics',
            title: 'Git Basics',
            description: 'Learn how to initialize a repo and make commits.',
            steps: [
                {
                    title: 'git init',
                    desc: 'Initialize a new Git repository. This creates the .git folder.',
                    command: 'git init',
                    action: () => visualizer.reset()
                },
                {
                    title: 'git commit',
                    desc: 'Save your changes to the history. Each commit is a snapshot of your project.',
                    command: 'git commit -m "First commit"',
                    action: () => visualizer.commit("First commit")
                },
                {
                    title: 'Another commit',
                    desc: 'Work on your project and commit again to build a timeline.',
                    command: 'git commit -m "Add feature X"',
                    action: () => visualizer.commit("Add feature X")
                }
            ]
        },
        {
            id: 'branching',
            title: 'Branching & Checkout',
            description: 'Learn how to work on features in parallel.',
            steps: [
                {
                    title: 'Initial state',
                    desc: 'Let\'s start with a few commits on main.',
                    command: 'git init\ngit commit',
                    action: () => {
                        visualizer.reset();
                        visualizer.commit("Initial");
                        visualizer.commit("Update");
                    }
                },
                {
                    title: 'git branch',
                    desc: 'Create a new branch called "feature". This doesn\'t move HEAD yet.',
                    command: 'git branch feature',
                    action: () => visualizer.branch("feature")
                },
                {
                    title: 'git checkout',
                    desc: 'Switch to the feature branch. HEAD now points to feature.',
                    command: 'git checkout feature',
                    action: () => visualizer.checkout("feature")
                },
                {
                    title: 'Commit on feature',
                    desc: 'Commits made now will only be on the feature branch.',
                    command: 'git commit -m "Work on feature"',
                    action: () => visualizer.commit("Work on feature")
                }
            ]
        },
        {
            id: 'merging',
            title: 'Merging',
            description: 'Combine work from different branches.',
            steps: [
                {
                    title: 'Setup',
                    desc: 'Create a feature branch with some work.',
                    command: 'git checkout -b feature',
                    action: () => {
                        visualizer.reset();
                        visualizer.commit("Main base");
                        visualizer.branch("feature");
                        visualizer.checkout("feature");
                        visualizer.commit("Feature work");
                    }
                },
                {
                    title: 'Back to main',
                    desc: 'Switch back to main to merge the feature.',
                    command: 'git checkout main',
                    action: () => visualizer.checkout("main")
                },
                {
                    title: 'git merge',
                    desc: 'Merge the feature branch into main. A merge commit is created.',
                    command: 'git merge feature',
                    action: () => visualizer.merge("feature")
                }
            ]
        },
        {
            id: 'rebasing',
            title: 'Rebasing',
            description: 'The alternative to merging for a cleaner history.',
            steps: [
                {
                    title: 'Diversion',
                    desc: 'Main and feature have diverged.',
                    command: 'git commit (on main and feature)',
                    action: () => {
                        visualizer.reset();
                        visualizer.commit("Base");
                        visualizer.branch("feature");
                        visualizer.commit("Main updated");
                        visualizer.checkout("feature");
                        visualizer.commit("Feature work");
                    }
                },
                {
                    title: 'git rebase',
                    desc: 'Replay feature commits on top of main. This results in a linear history.',
                    command: 'git rebase main',
                    action: () => visualizer.rebase("main")
                }
            ]
        }
    ];

    // Data: Cheatsheet
    const cheatsheet = [
        { cat: 'Setup', cmd: 'git init', desc: 'Initialize a local Git repo' },
        { cat: 'Basics', cmd: 'git add .', desc: 'Add all files to staging' },
        { cat: 'Basics', cmd: 'git commit -m "[msg]"', desc: 'Commit with message' },
        { cat: 'Basics', cmd: 'git status', desc: 'Check status of files' },
        { cat: 'Branching', cmd: 'git branch [name]', desc: 'Create a new branch' },
        { cat: 'Branching', cmd: 'git checkout [name]', desc: 'Switch to a branch' },
        { cat: 'Branching', cmd: 'git merge [name]', desc: 'Merge branch into current' },
        { cat: 'Undoing', cmd: 'git reset --hard [id]', desc: 'Discard all local changes' },
        { cat: 'Remote', cmd: 'git push origin [branch]', desc: 'Push commits to remote' },
        { cat: 'Remote', cmd: 'git pull', desc: 'Download and merge remote changes' }
    ];

    // Tab Logic
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tabContents.forEach(c => c.classList.add('hidden'));
            
            tab.classList.add('active');
            document.getElementById(`${tab.dataset.tab}-tab`).classList.remove('hidden');
        });
    });

    // Populate Lessons
    lessons.forEach((lesson, index) => {
        const li = document.createElement('li');
        li.className = 'lesson-item';
        li.innerHTML = `<strong>${lesson.title}</strong><br><small>${lesson.description}</small>`;
        li.addEventListener('click', () => startLesson(index));
        lessonList.appendChild(li);
    });

    // Populate Cheatsheet
    function renderCheatsheet(filter = '') {
        cheatsheetContent.innerHTML = '';
        let currentCat = '';
        
        cheatsheet
            .filter(item => item.cmd.includes(filter) || item.desc.toLowerCase().includes(filter.toLowerCase()))
            .forEach(item => {
                if (item.cat !== currentCat) {
                    currentCat = item.cat;
                    const h3 = document.createElement('h3');
                    h3.textContent = currentCat;
                    h3.style.margin = '15px 0 10px 0';
                    h3.style.fontSize = '0.9rem';
                    h3.style.color = 'var(--text-muted)';
                    cheatsheetContent.appendChild(h3);
                }

                const card = document.createElement('div');
                card.className = 'command-card';
                card.innerHTML = `
                    <div class="command-header">
                        <span class="command-name">${item.cmd}</span>
                        <button class="copy-btn" data-cmd="${item.cmd}">Copy</button>
                    </div>
                    <p style="font-size: 0.8rem; color: var(--text-muted)">${item.desc}</p>
                `;
                cheatsheetContent.appendChild(card);
            });

        // Copy events
        document.querySelectorAll('.copy-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                navigator.clipboard.writeText(btn.dataset.cmd);
                showToast();
            });
        });
    }
    renderCheatsheet();

    // Search Cheatsheet
    document.getElementById('command-search').addEventListener('input', (e) => {
        renderCheatsheet(e.target.value);
    });

    // Lesson Management
    function startLesson(index) {
        currentLesson = lessons[index];
        currentStepIndex = 0;
        
        // Update UI
        document.querySelectorAll('.lesson-item').forEach((item, i) => {
            item.classList.toggle('active', i === index);
        });

        updateStep();
    }

    function updateStep() {
        if (!currentLesson) return;
        
        const step = currentLesson.steps[currentStepIndex];
        
        lessonTitle.textContent = step.title;
        lessonDesc.textContent = step.desc;
        terminalOutput.textContent = `$ ${step.command}`;
        
        // Run the visual action
        step.action();
        
        // Update progress
        const progress = ((currentStepIndex + 1) / currentLesson.steps.length) * 100;
        progressBar.style.width = `${progress}%`;
        
        // Update buttons
        prevBtn.disabled = currentStepIndex === 0;
        nextBtn.disabled = currentStepIndex === currentLesson.steps.length - 1;
    }

    prevBtn.addEventListener('click', () => {
        if (currentStepIndex > 0) {
            currentStepIndex--;
            updateStep();
        }
    });

    nextBtn.addEventListener('click', () => {
        if (currentStepIndex < currentLesson.steps.length - 1) {
            currentStepIndex++;
            updateStep();
        }
    });

    // Simulator Logic
    document.getElementById('sim-commit').addEventListener('click', () => {
        const msg = prompt("Commit message:", "Manual commit") || "Manual commit";
        visualizer.commit(msg);
        terminalOutput.textContent = `$ git commit -m "${msg}"`;
    });

    document.getElementById('sim-branch').addEventListener('click', () => {
        const name = prompt("Branch name:", "feature-" + Math.floor(Math.random() * 100)) || "feature";
        visualizer.branch(name);
        terminalOutput.textContent = `$ git branch ${name}`;
    });

    document.getElementById('sim-checkout').addEventListener('click', () => {
        const name = prompt("Branch to checkout:", "main");
        if (name) {
            visualizer.checkout(name);
            terminalOutput.textContent = `$ git checkout ${name}`;
        }
    });

    document.getElementById('sim-merge').addEventListener('click', () => {
        const name = prompt("Branch to merge INTO current:", "feature");
        if (name) {
            visualizer.merge(name);
            terminalOutput.textContent = `$ git merge ${name}`;
        }
    });

    document.getElementById('sim-reset').addEventListener('click', () => {
        if (confirm("Reset the entire tree?")) {
            visualizer.reset();
            terminalOutput.textContent = `$ git init`;
        }
    });

    // Utils
    function showToast() {
        toast.classList.remove('hidden');
        setTimeout(() => toast.classList.add('hidden'), 2000);
    }

    // Initialize with a default state
    visualizer.commit("Initial commit");
});
