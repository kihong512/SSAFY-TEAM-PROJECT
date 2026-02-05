package com.ragohaltte.backend.clicker.repository;

import com.ragohaltte.backend.clicker.entity.UserClicker;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserClickerRepository extends JpaRepository<UserClicker, Long> {
}
