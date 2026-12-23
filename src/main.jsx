import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Layout from "./components/Layout";
import ErrorBoundary from "./pneumevolve-v2/components/ErrorBoundary.jsx";
import Home from "./Pages/Home.jsx";
import LastVisitedPathSaver from "@/components/LastVisitedPathSaver";
 
import Forge from "./Pages/Forge";
import ForgeItemPage from "./Pages/ForgeItemPage";
import Problems from "./pneumevolve-v2/pages/Problems";
import ProblemDetail from "./Pages/ProblemDetail.jsx";
 
import Messages from "@/components/dashboard/Messages.jsx";
import SpotlightArchive from "./Pages/SpotlightArchive.jsx";
import TokenLedger from "./pneumevolve-v2/pages/TokenLedger";
import DailyUse from "./pneumevolve-v2/pages/DailyUse";
import SiteMap from "./Pages/SiteMap";
import Adventure from "./Pages/onboarding/Adventure.jsx";
import Build from "./Pages/onboarding/Build.jsx";
import MyTree from "./Pages/onboarding/MyTree.jsx";
import Signup from "./Pages/Signup";
import Login from "./Pages/Login";
import Account from "./Pages/Account";
import ForgotPassword from "./Pages/ForgotPassword";
import ResetPassword from "./Pages/ResetPassword";
import SmartJournal from "./Pages/SmartJournal";
import Journal from "./Pages/Journal";
import MealPlanning from "./Pages/MealPlanning";
import CategoryManager from "./Pages/CategoryManager";
import FoodInventory from "./Pages/FoodInventory";
import Recipes from "./Pages/Recipes";
import GroceryList from "./Pages/GroceryList";
import ProjectList from "./Pages/ProjectList";
import ProjectDetail from "./Pages/ProjectDetail";
import BlogHome from "./Pages/blog/BlogHome";
import BlogPost from "./Pages/blog/BlogPost";
import CreatePost from "./Pages/blog/CreatePost";
import EditPost from "./Pages/blog/EditPost";
import CommunityList from "./Pages/CommunityList";
import Community from "./Pages/Community";
import DreamMachine from "./Pages/DreamMachine";
import WeDream from "./Pages/WeDream";
import GardenBlitz from "./Pages/GardenBlitz";
import GardenDirectory from "./Pages/GardenDirectory";
import GardenDetails from "./Pages/GardenDetails";
import ZenFreeskates from "./Pages/ZenFreeskates";
import Experiments from "./Pages/Experiments";
import TextGame from "./Pages/TextGame";
import Tarot from "./Pages/Tarot";
import Meditation from "./Pages/Meditation";
import WeChoose from "./Pages/WeChoose";
import WeLearn from "./Pages/WeLearn";
import WePlan from "./Pages/WePlan";
import WeGreen from "./Pages/WeGreen";
import WeHelp from "./Pages/WeHelp";
import WeDo from "./Pages/WeDo";
import GardenGame from "./Pages/gardengame/GardenGame.jsx";
import FarmGame from "./Pages/farmgame/FarmGame.jsx";
import LivingPlan from "./Pages/LivingPlan";
import NotesPage from "./Pages/NotesPage";
import ProblemPage from "./Pages/problemsolving/ProblemPage.jsx";
import AaronsPage from "./Pages/AaronsPage";
import SheasGarden from "./Pages/SheasGarden";
import DecisionBoard from "./Pages/DecisionBoard.jsx";
import FlowMapToolPage from "@/Pages/FlowMapToolPage";
import Relief from "@/Pages/Relief";
import ToolsHome from "@/Pages/ToolsHome";
import WidgetLibrary from "@/Pages/WidgetLibrary";
import SkippedStep from "@/Pages/SkippedStep";
import RequireAuth from "@/components/RequireAuth";
import PreForgeLocal from "@/Pages/PreForgeLocal";
import PreForge from "@/Pages/PreForge";
import { StillnessList, StillnessSession, StillnessJoin } from "@/Pages/SharedStillness";
import RootWork from "./Pages/rootwork/RootWork";
import Thoughts from "./Pages/Thoughts";

import ClearAndCalm from "./Pages/ClearAndCalm";
import About from "./Pages/About";

import PwaManifest from "@/components/PwaManifest";

import FireflyGame from "./Pages/Firefly/index";

import SlalomPage from "@/Pages/Slalom";

import StrongholdGame from "@/Pages/Stronghold"

import InkRunGame from "@/Pages/InkRun"

import HomesteadGame from "@/Pages/Homestead"

import DeadMilesGame from "@/Pages/Dead Miles"

import ZomBase from "@/Pages/ZomBase"

import GameTestGame from "@/Pages/GameTest"

import Learning from "@/Pages/Learning/learning"

import HabitGrid from "@/Pages/HabitGrid"

import DoorSalesTracker from "@/Pages/DoorSalesTracker"


import ElementArena from "@/Pages/ElementArena";

import ElementGame from "@/games/element-lab/ElementLab.jsx";

import CritterQuest from './games/critterquest/CritterQuest.jsx';

import DungeonTown from './games/dungeon-town/DungeonTown';

import ArcadeGame from "@/Pages/Arcade";

import ChasingUtopia from "@/Pages/ChasingUtopia/ChasingUtopia.jsx";
 
import { HelmetProvider } from "react-helmet-async";
import "./index.css";
import { API_URL, ENV } from "@/lib/env";
import { api } from "@/lib/api";
import PrivacyPolicy from "./legal/PrivacyPolicy";
import Terms from "./legal/Terms";
import CookiePolicy from "./legal/CookiePolicy";
 
function Root() {
  React.useEffect(() => {
    api
      .get("/health")
      .then((r) => console.log("[/health]", r.data))
      .catch((e) => console.warn("[/health ERR]", e?.message));
  }, []);
 
  return (
      <HelmetProvider>
        <AuthProvider>
          <BrowserRouter>
            <LastVisitedPathSaver />
            <PwaManifest />
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="/sitemap" element={<SiteMap />} />
 
                {/* Forge */}
                <Route path="/forge" element={<ErrorBoundary><Forge /></ErrorBoundary>} />
                <Route path="/forge/:id" element={<ForgeItemPage />} />
                <Route path="/forge2" element={<Navigate to="/forge" replace />} />
                <Route path="/forge2/:id" element={<Navigate to="/forge" replace />} />
 
                <Route path="/problems" element={<Problems />} />
                <Route path="/forge/problems/:id" element={<ProblemDetail />} />
 
                <Route path="/messages" element={<Messages />} />
                <Route path="/spotlight-archive" element={<SpotlightArchive />} />
                <Route path="/token-ledger" element={<TokenLedger />} />
                <Route path="/daily-use" element={<DailyUse />} />
                <Route path="/adventure" element={<Adventure />} />
                <Route path="/build" element={<Build />} />
                <Route path="/my-tree" element={<MyTree />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/login" element={<Login />} />
                <Route path="/account" element={<Account />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/smart-journal" element={<SmartJournal />} />
                <Route path="/journal" element={<Journal />} />
                <Route path="/meal-planning" element={<MealPlanning />} />
                <Route path="/category-manager" element={<CategoryManager />} />
                <Route path="/food-inventory" element={<FoodInventory />} />
                <Route path="/recipes" element={<Recipes />} />
                <Route path="/grocery-list" element={<GroceryList />} />
                <Route path="/projects" element={<ProjectList />} />
                <Route path="/projects/:id" element={<ProjectDetail />} />
                <Route path="/blog" element={<BlogHome />} />
                <Route path="/blog/new" element={<CreatePost />} />
                <Route path="/blog/:id" element={<BlogPost />} />
                <Route path="/blog/:id/edit" element={<EditPost />} />
                <Route path="/communities" element={<CommunityList />} />
                <Route path="/communities/:communityId" element={<Community />} />
                <Route
                  path="/experiments/dream-machine"
                  element={
                    <RequireAuth>
                      <DreamMachine />
                    </RequireAuth>
                  }
                />
                <Route path="/we-dream" element={<WeDream />} />
                <Route path="/garden-blitz" element={<GardenBlitz />} />
                <Route path="/garden-directory" element={<GardenDirectory />} />
                <Route path="/garden-details/:id" element={<GardenDetails />} />
                <Route path="/zen-freeskates" element={<ZenFreeskates />} />
                <Route path="/experiments" element={<Experiments />} />
                <Route path="/text-game" element={<TextGame />} />
                <Route path="/tarot" element={<Tarot />} />
                <Route path="/meditation" element={<Meditation />} />
                <Route path="/we-choose" element={<WeChoose />} />
                <Route path="/we-learn" element={<WeLearn />} />
                <Route path="/we-plan" element={<WePlan />} />
                <Route path="/we-green" element={<WeGreen />} />
                <Route path="/we-help" element={<WeHelp />} />
                <Route path="/we-do" element={<WeDo />} />
                <Route path="/garden-game" element={<GardenGame />} />
                <Route path="/farm-game" element={<FarmGame />} />
                <Route path="/living-plan" element={<LivingPlan />} />
                <Route path="/notes/:index" element={<NotesPage />} />
                <Route path="/problem-page" element={<ProblemPage />} />
                <Route path="/aaron" element={<AaronsPage />} />
                <Route path="/garden" element={<SheasGarden />} />
                <Route path="/decision-board" element={<DecisionBoard />} />
                <Route path="/flow" element={<FlowMapToolPage />} />
                <Route path="/relief" element={<Relief />} />
                <Route path="/tools" element={<ToolsHome />} />
                <Route path="/tools/library" element={<WidgetLibrary />} />
                <Route path="/skipped-step" element={<SkippedStep />} />
                <Route path="/preforge-local" element={<PreForgeLocal />} />
                <Route path="/preforge" element={<PreForge />} />
 
                {/* Shared Stillness — join must come before :groupId to avoid route collision */}
                <Route path="/stillness" element={<StillnessList />} />
                <Route path="/stillness/join/:inviteCode" element={<StillnessJoin />} />
                <Route path="/stillness/:groupId" element={<StillnessSession />} />

                <Route path="/rootwork" element={<RootWork />} />
                <Route path="/thoughts" element={<Thoughts />} />

                <Route path="/clear-and-calm" element={<RequireAuth><ClearAndCalm /></RequireAuth>} />
                <Route path="/about" element={<About />} />

                <Route path="/firefly" element={<RequireAuth><FireflyGame /></RequireAuth>} />

                <Route path="/slalom" element={<SlalomPage />} />

                <Route path="/stronghold" element={<StrongholdGame />} />

                <Route path="/inked" element={<InkRunGame />} />

                <Route path="/homestead" element={<HomesteadGame />} />

                <Route path="/dead-miles" element={<DeadMilesGame />} />

                <Route path="/zombase" element={<ZomBase />} />

                <Route path="/game-test" element={<GameTestGame />} />

                <Route path="/learning" element={<Learning />} />

                <Route path="/habit-grid" element={<HabitGrid />} />

                <Route path="/door-sales" element={<DoorSalesTracker />} />

                <Route path="/elements" element={<ElementGame />} />

                <Route path="/element-arena" element={<ElementArena />} />

                <Route path="/critter-quest" element={<CritterQuest />} />

                <Route path="/dungeon-town" element={<DungeonTown />} />

                <Route path="/arcade" element={<RequireAuth><ArcadeGame /></RequireAuth>} />

                <Route path="/chasing-utopia" element={<ChasingUtopia />} />

                
 
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/cookies" element={<CookiePolicy />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </HelmetProvider>
    
  );
}
 
console.log("[ENV]", ENV);
console.log("[API_URL at runtime]", API_URL);
ReactDOM.createRoot(document.getElementById("root")).render(<Root />);