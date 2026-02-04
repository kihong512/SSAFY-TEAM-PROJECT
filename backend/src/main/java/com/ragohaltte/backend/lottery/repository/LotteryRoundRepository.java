package com.ragohaltte.backend.lottery.repository;

import com.ragohaltte.backend.lottery.entity.LotteryRound;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface LotteryRoundRepository extends JpaRepository<LotteryRound, Long> {
    Optional<LotteryRound> findByRoundNumber(Integer roundNumber);
}
