package com.pathfinding;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("prod")
class PathfindingApiTest {

    @Autowired
    private MockMvc mvc;

    private ResultActions solve(String end) throws Exception {
        String body = """
            {"grid": [["empty", "wall"], ["empty", "empty"]],
             "start": {"row": 0, "col": 0}, "end": %s, "algorithm": "dijkstra"}
            """.formatted(end);
        return mvc.perform(post("/api/pathfind").contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void solvesAGrid() throws Exception {
        solve("{\"row\": 1, \"col\": 1}")
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.success").value(true))
            .andExpect(jsonPath("$.path.length()").value(3));
    }

    @Test
    void rejectsAnEndOutsideTheGrid() throws Exception {
        solve("{\"row\": 9, \"col\": 9}").andExpect(status().isBadRequest());
    }

    @Test
    void rejectsAnEndOnAWall() throws Exception {
        solve("{\"row\": 0, \"col\": 1}").andExpect(status().isBadRequest());
    }

    @Test
    void rejectsAMissingEnd() throws Exception {
        solve("null").andExpect(status().isBadRequest());
    }
}
