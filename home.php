<?php
session_start();

//redirect
if (!isset($_SESSION['name'])) {
    header("Location: index.php");
    exit();
}

$username = $_SESSION['name'];
?>


<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>REDEYE - Home</title>
  <link rel="stylesheet" href="css/styles.css" />
</head>
<body>
  <header class="site-header">
    <div class="brand">
      <h1> <span class="red">RED</span> EYE</h1>
      <span class="tag">track • discover • organize</span>
    </div>

    <div class="header-actions">
      <input id="searchInput" type="search" placeholder="Search movies, actors, directors..." />
      <button id="openWatchlistsBtn" class="btn">Watchlists</button>
      <button id="openListsBtn" class="btn">My Lists</button>
      <form action="logout.php" method="post">
        <button id="logoutBtn" class="btn">LogOut</button> 
      </form>
    </div>
  </header>


  <main class="main">
    <aside class="left-col">
      <h2>Welcome, <?php echo htmlspecialchars($username); ?>!</h2>
      <section class="panel">
        <h3>Filters</h3>
        <label>
          <select id="genreFilter">
            <option value="">All genres</option>
          </select>
        </label>
        <label>
          <select id="yearFilter">
            <option value="">Any year</option>
          </select>
        </label>
        <label>
          Sort:
          <select id="sortSelect">
            <option value="title">Title A→Z</option>
            <option value="year-desc">Newest</option>
            <option value="year-asc">Oldest</option>
          </select>
        </label>
      </section>

      <section class="panel" id="watchlistPanel">
        <h3>Quick watchlist</h3>
        <ul id="watchlistQuick">

        </ul>
      </section>

      <section class="panel">
        <h3>About</h3>
        <p>The perfect website for all you movie junkies out there</p>
      </section>
    </aside>

    <section class="content-col">
      <div class="toolbar">
        <div class="counts"><span id="resultCount">0</span> results</div>
        <div class="view-toggle">
          <!-- future: grid/list toggle -->
        </div>
      </div>

      <div id="grid" class="grid">
        <!-- movie cards injected here -->
      </div>
    </section>

    <aside class="right-col">
      <section class="panel">
        <h3>Create custom list</h3>
        <input id="newListName" placeholder="e.g. Sci-fi Collection" />
        <button id="createListBtn" class="create-btn">Create</button>
        <div id="customLists"></div>
      </section>

      <section class="panel">
        <h3>Selected movie</h3>
        <div id="selectedMovieSummary">Click a movie to open details</div>
      </section>
    </aside>
  </main>

  <!-- Movie Detail Modal -->
  <div id="movieModal" class="modal hidden" aria-hidden="true">
    <div class="modal-content">
      <button class="modal-close" id="closeMovieModal">&times;</button>
      <div id="movieDetail"></div>
    </div>
  </div>

  <!-- Actor Modal -->
  <div id="actorModal" class="modal hidden" aria-hidden="true">
    <div class="modal-content">
      <button class="modal-close" id="closeActorModal">&times;</button>
      <div id="actorDetail"></div>
    </div>
  </div>

  <!-- Simple confirmation toast -->
  <div id="toast" class="toast hidden"></div>

  <script src="app.js" type="module"></script>
</body>
</html>
