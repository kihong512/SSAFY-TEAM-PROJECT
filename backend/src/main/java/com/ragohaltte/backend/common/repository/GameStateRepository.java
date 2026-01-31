package com.ragohaltte.backend.common.repository;

import com.ragohaltte.backend.common.entity.GameState;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface GameStateRepository extends JpaRepository<GameState, Long> {
}
