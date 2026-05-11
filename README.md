# LeetCode Visualizer

An interactive LeetCode problem visualizer built with Vite, React, and TypeScript. This project provides a collection of algorithm visualizations and polished UI components for exploring, testing, and stepping through solutions.

<div align="center">
  <img src="public/screenshot.png" alt="LeetCode Visualizer Showcase" width="1000" />
</div>

## Project Architecture

- Build: Vite + TypeScript for fast dev feedback and optimized production bundles.
- Entry: `src/main.tsx` mounts the React app and applies global styles.
- App shell: `src/App.tsx` contains the main layout and routes that load individual algorithm pages.
- Algorithms: `src/algorithms/` contains one React component per problem (e.g. `CloneGraph.tsx`, `RottingOranges.tsx`). Each component encapsulates the visualization, controls (play/pause/step), and example cases.
- UI Components: `src/components/` holds reusable pieces such as `CaseInputsCard.tsx`, `CodeWithNotes.tsx`, and `ComplexityAnalysisCard.tsx` used across the problem pages.
- Static assets: `public/` for images and other static files.

This structure keeps visualization logic co-located with its UI so each problem component is self-contained and easy to extend.

## UI — User-facing strengths

- Interactive, focused visualizations: Each algorithm component presents a step-by-step playback UI that lets users play, pause, move forward/backward, and jump to specific steps for clearer mental models.
- Concise case input experience: `CaseInputsCard` offers an approachable form for entering test cases and seeing immediate visual feedback, reducing friction for experimentation.
- Integrated code + notes: `CodeWithNotes` shows code side-by-side with explanatory notes, helping learners connect implementation with behavior during the visualization.
- Clear complexity insights: `ComplexityAnalysisCard` provides immediate time/space complexity information so users can reason about trade-offs without leaving the UI.
- Component reuse and consistency: Shared components and a central header/context (`HeaderMetaContext.tsx`) ensure consistent styling, metadata, and behavior across problem pages.
- Performance-minded layout: By organizing each problem as an independent React component, the app can lazy-load pages and reduce initial bundle size (easy to extend to route-based code splitting).

These choices prioritize the user experience for learners: low friction to try cases, clear explanations, and tight coupling between code and visualization.

## Run Locally

Prerequisites: Node.js (recommended LTS) and npm

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the dev server:

   ```bash
   npm run dev
   ```

3. Open the app at the URL printed by Vite (usually `http://localhost:5173`).

## Future Roadmap

Our long-term vision is to evolve this project into an in-depth educational tool that helps users intuitively understand complex code structures and execution flow:

- **Code-to-Visual Bi-directional Mapping**: Implementing AST-based integration so that hovering over variables, loops, or functions in the code instantly highlights corresponding visual bounds (e.g., highlighting specific graph nodes or DP table boundaries).
- **Call Stack & Recursion Tree Visualization**: Demystifying recursive algorithms, backtracking, and DFS by rendering dynamic, real-time visual representations of the call stack and memory layout.
- **Control Flow & State Tracking**: Visually mapping how the program counter traverses non-linear code blocks (branches, loops) while explicitly tracking the scope lifecycle of variables. 
- **Live Code Sandbox**: Enabling users to directly modify the algorithm's code in the browser to instantly see how their structural structural changes alter the resulting execution visually.


## Notes

- If this repository contains environment-specific keys (e.g., API keys), do not commit them—use a `.env.local` and update `.gitignore` as needed.

---

If you'd like, I can commit this change and push it to the repository; say `yes` and I'll prepare and run the git commands.
