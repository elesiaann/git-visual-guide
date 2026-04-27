/**
 * Git Visual Guide - Animation Engine
 * Handles the logical Git tree and SVG rendering
 */

class Commit {
    constructor(id, parentIds = [], message = "", branch = "main") {
        this.id = id;
        this.parentIds = parentIds;
        this.message = message;
        this.branch = branch;
        this.x = 0;
        this.y = 0;
        this.isMerge = parentIds.length > 1;
    }
}

class GitVisualizer {
    constructor(svgId) {
        this.svg = document.getElementById(svgId);
        this.nodesLayer = document.getElementById('nodes-layer');
        this.edgesLayer = document.getElementById('edges-layer');
        this.labelsLayer = document.getElementById('labels-layer');
        this.headPointer = document.getElementById('head-pointer');
        this.headLabel = document.getElementById('head-label');

        this.commits = new Map();
        this.branches = { "main": null }; // name -> head commit id
        this.currentBranch = "main";
        this.headCommitId = null;
        
        this.config = {
            nodeRadius: 15,
            xStep: 80,
            yStep: 60,
            startY: 100,
            startX: 50,
            colors: {
                main: "#3498db",
                feature: "#2ecc71",
                hotfix: "#e74c3c",
                develop: "#f1c40f"
            }
        };

        this.branchYPositions = { "main": this.config.startY };
        this.nextYPosition = this.config.startY + this.config.yStep;
    }

    reset() {
        this.commits.clear();
        this.branches = { "main": null };
        this.currentBranch = "main";
        this.headCommitId = null;
        this.branchYPositions = { "main": this.config.startY };
        this.nextYPosition = this.config.startY + this.config.yStep;
        this.clearSvg();
        this.updateHeadPointer();
    }

    clearSvg() {
        this.nodesLayer.innerHTML = '';
        this.edgesLayer.innerHTML = '';
        this.labelsLayer.innerHTML = '';
    }

    commit(message) {
        const id = Math.random().toString(16).substring(2, 8);
        const parents = this.headCommitId ? [this.headCommitId] : [];
        const commit = new Commit(id, parents, message, this.currentBranch);
        
        // Calculate position
        const parentCommit = this.headCommitId ? this.commits.get(this.headCommitId) : null;
        commit.x = parentCommit ? parentCommit.x + this.config.xStep : this.config.startX;
        commit.y = this.branchYPositions[this.currentBranch];

        this.commits.set(id, commit);
        this.branches[this.currentBranch] = id;
        this.headCommitId = id;

        this.render();
        return id;
    }

    branch(name) {
        if (this.branches[name]) return;
        this.branches[name] = this.headCommitId;
        if (!this.branchYPositions[name]) {
            this.branchYPositions[name] = this.nextYPosition;
            this.nextYPosition += this.config.yStep;
        }
        this.render();
    }

    checkout(branchOrCommit) {
        if (this.branches[branchOrCommit] !== undefined) {
            this.currentBranch = branchOrCommit;
            this.headCommitId = this.branches[branchOrCommit];
        } else if (this.commits.has(branchOrCommit)) {
            this.headCommitId = branchOrCommit;
            // Detached HEAD logic could go here
        }
        this.updateHeadPointer();
    }

    merge(branchName) {
        const sourceId = this.branches[branchName];
        const targetId = this.branches[this.currentBranch];
        
        if (!sourceId || sourceId === targetId) return;

        const id = `merge-${Math.random().toString(16).substring(2, 5)}`;
        const commit = new Commit(id, [targetId, sourceId], `Merge branch '${branchName}'`, this.currentBranch);
        
        const targetCommit = this.commits.get(targetId);
        const sourceCommit = this.commits.get(sourceId);
        
        commit.x = Math.max(targetCommit.x, sourceCommit.x) + this.config.xStep;
        commit.y = this.branchYPositions[this.currentBranch];

        this.commits.set(id, commit);
        this.branches[this.currentBranch] = id;
        this.headCommitId = id;

        this.render();
    }

    rebase(branchName) {
        // Simple rebase visualization: move commits from current branch on top of target branch
        const targetId = this.branches[branchName];
        if (!targetId) return;

        // Find commits in current branch that are not in target branch
        // This is a simplified version for visualization
        const currentPath = this.getHistory(this.headCommitId);
        const targetPath = this.getHistory(targetId);
        const targetIds = new Set(targetPath.map(c => c.id));
        
        const toReplay = currentPath.filter(c => !targetIds.has(c.id)).reverse();
        
        if (toReplay.length === 0) {
            this.checkout(branchName);
            return;
        }

        let lastId = targetId;
        toReplay.forEach(c => {
            const targetCommit = this.commits.get(lastId);
            const newId = `rb-${c.id}`;
            const newCommit = new Commit(newId, [lastId], c.message, this.currentBranch);
            newCommit.x = targetCommit.x + this.config.xStep;
            newCommit.y = this.branchYPositions[this.currentBranch];
            
            this.commits.set(newId, newCommit);
            lastId = newId;
        });

        this.branches[this.currentBranch] = lastId;
        this.headCommitId = lastId;
        this.render();
    }

    getHistory(startId) {
        const history = [];
        let curr = this.commits.get(startId);
        while (curr) {
            history.push(curr);
            curr = this.commits.get(curr.parentIds[0]);
        }
        return history;
    }

    render() {
        this.clearSvg();
        
        // Render Edges
        this.commits.forEach(commit => {
            commit.parentIds.forEach(parentId => {
                const parent = this.commits.get(parentId);
                if (parent) {
                    this.drawEdge(parent, commit);
                }
            });
        });

        // Render Nodes
        this.commits.forEach(commit => {
            this.drawNode(commit);
        });

        // Render Branch Labels
        Object.keys(this.branches).forEach(name => {
            const commitId = this.branches[name];
            if (commitId) {
                const commit = this.commits.get(commitId);
                this.drawBranchLabel(name, commit);
            }
        });

        this.updateHeadPointer();
    }

    drawNode(commit) {
        const color = this.config.colors[commit.branch] || this.config.colors.main;
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", commit.x);
        circle.setAttribute("cy", commit.y);
        circle.setAttribute("r", this.config.nodeRadius);
        circle.setAttribute("fill", commit.isMerge ? "#fff" : color);
        circle.setAttribute("stroke", color);
        circle.setAttribute("stroke-width", "2");
        
        circle.addEventListener('click', () => {
            console.log(`Commit: ${commit.message} (${commit.id})`);
        });

        this.nodesLayer.appendChild(circle);

        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", commit.x);
        text.setAttribute("y", commit.y + 5);
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("fill", commit.isMerge ? "#000" : "#fff");
        text.setAttribute("font-size", "10px");
        text.setAttribute("font-family", "monospace");
        text.textContent = commit.id;
        this.labelsLayer.appendChild(text);
    }

    drawEdge(start, end) {
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        
        let d;
        if (dy === 0) {
            d = `M ${start.x} ${start.y} L ${end.x} ${end.y}`;
        } else {
            // Curved edge for branching/merging
            const cp1x = start.x + dx * 0.5;
            const cp1y = start.y;
            const cp2x = start.x + dx * 0.5;
            const cp2y = end.y;
            d = `M ${start.x} ${start.y} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${end.x} ${end.y}`;
        }

        path.setAttribute("d", d);
        path.setAttribute("stroke", "#666");
        path.setAttribute("stroke-width", "2");
        path.setAttribute("fill", "none");
        path.setAttribute("marker-end", "url(#arrowhead)");
        this.edgesLayer.appendChild(path);
    }

    drawBranchLabel(name, commit) {
        const color = this.config.colors[name] || this.config.colors.main;
        const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        
        const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        
        text.textContent = name;
        text.setAttribute("x", commit.x);
        text.setAttribute("y", commit.y - 30);
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("fill", "#fff");
        text.setAttribute("font-size", "12px");
        text.setAttribute("font-family", "monospace");
        
        this.labelsLayer.appendChild(text);
        
        // Optional: draw a box around branch name
    }

    updateHeadPointer() {
        if (!this.headCommitId) {
            this.headPointer.setAttribute("opacity", "0");
            this.headLabel.setAttribute("opacity", "0");
            return;
        }

        const commit = this.commits.get(this.headCommitId);
        if (!commit) return;

        this.headPointer.setAttribute("opacity", "1");
        this.headLabel.setAttribute("opacity", "1");
        
        const x = commit.x - 25;
        const y = commit.y;
        
        this.headPointer.setAttribute("d", `M ${x - 20} ${y} L ${x - 5} ${y}`);
        this.headLabel.setAttribute("x", x - 25);
        this.headLabel.setAttribute("y", y + 5);
        this.headLabel.textContent = `HEAD -> ${this.currentBranch}`;
    }
}

// Export for use in script.js
window.GitVisualizer = GitVisualizer;
