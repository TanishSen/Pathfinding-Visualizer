package com.pathfinding;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.pathfinding.dto.Coordinate;
import com.pathfinding.dto.PathfindingRequest;
import com.pathfinding.dto.PathfindingResponse;
import com.pathfinding.service.PathfindingService;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class PathfindingServiceTest {

    private final PathfindingService service = new PathfindingService();

    /** '#' is a wall. The route runs from the top-left corner to the bottom-right one. */
    private PathfindingResponse solve(String algorithm, String... rows) {
        String[][] grid = Arrays.stream(rows)
            .map(row -> row.chars().mapToObj(c -> c == '#' ? "wall" : "empty").toArray(String[]::new))
            .toArray(String[][]::new);
        Coordinate end = new Coordinate(grid.length - 1, grid[0].length - 1);
        return service.executeAlgorithm(new PathfindingRequest(grid, new Coordinate(0, 0), end, algorithm));
    }

    @ParameterizedTest
    @ValueSource(strings = {"bfs", "dfs", "dijkstra", "astar"})
    void findsAConnectedRoute(String algorithm) {
        PathfindingResponse response = solve(algorithm, "..#..", "..#..", ".....");
        List<Coordinate> path = response.getPath();

        assertTrue(response.isSuccess());
        assertEquals(0, path.get(0).getRow() + path.get(0).getCol());
        for (int i = 1; i < path.size(); i++) {
            int moved = Math.abs(path.get(i).getRow() - path.get(i - 1).getRow())
                + Math.abs(path.get(i).getCol() - path.get(i - 1).getCol());
            assertEquals(1, moved);
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"bfs", "dijkstra", "astar"})
    void optimalAlgorithmsFindTheShortestRoute(String algorithm) {
        assertEquals(7, solve(algorithm, "..#..", "..#..", ".....").getPath().size());
    }

    @ParameterizedTest
    @ValueSource(strings = {"bfs", "dfs", "dijkstra", "astar"})
    void reportsWhenThereIsNoRoute(String algorithm) {
        PathfindingResponse response = solve(algorithm, "..#.", "..#.");
        assertFalse(response.isSuccess());
        assertTrue(response.getPath().isEmpty());
    }

    @ParameterizedTest
    @ValueSource(strings = {"bfs", "dfs", "dijkstra", "astar"})
    void findsNoRouteWhenAnEndpointIsAWall(String algorithm) {
        for (String row : List.of("#..", "..#", "#")) {
            PathfindingResponse response = solve(algorithm, row);
            assertFalse(response.isSuccess());
            assertTrue(response.getVisitedNodes().isEmpty());
            assertTrue(response.getPath().isEmpty());
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"bfs", "dfs", "dijkstra", "astar"})
    void treatsAMissingCellAsEmpty(String algorithm) {
        PathfindingRequest request =
            new PathfindingRequest(new String[1][3], new Coordinate(0, 0), new Coordinate(0, 2), algorithm);
        assertEquals(3, service.executeAlgorithm(request).getPath().size());
    }

    @Test
    void rejectsAnUnknownAlgorithm() {
        assertFalse(solve("greedy", "..").isSuccess());
    }
}
