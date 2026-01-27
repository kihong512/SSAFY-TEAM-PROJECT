package com.ragohaltte.backend.broadcast.repository;

import com.ragohaltte.backend.broadcast.entity.StreamLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface StreamLogRepository extends JpaRepository<StreamLog, Long> {
}